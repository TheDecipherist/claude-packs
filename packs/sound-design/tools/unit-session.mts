// unit-session: the cheap, exact points of measuring an external unit, one subcommand each (the rest is the skills' text).
//   node .claude/tools/unit-session.mjs wav <take.wav> --rate 44100 --bits 24 [--channels 2]   header read before a take is trusted
//   node .claude/tools/unit-session.mjs peak <take.wav> [--window -12,-9] [--stop -6]            the take's peak in dBFS, both channels
//   node .claude/tools/unit-session.mjs lock <unit> [--dir <folder>] [--pid N]                    one controller of a unit at a time
//   node .claude/tools/unit-session.mjs unlock <unit> [--dir <folder>] [--pid N]
// Exit 0: passes. Exit 1: refused, the reason printed. Exit 2: misuse. The lock's pid is the session's own process (default: this tool's parent).
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isMain } from '../hooks/lib/hook-log.mts';
import { parseJson } from '../hooks/lib/json.mts';

/** What a WAV file's header says about its samples. */
export interface WavInfo { rate: number; bits: number; channels: number; float: boolean; dataStart: number; dataBytes: number }

/** Read the fmt and data chunks of a RIFF/WAVE file; undefined when it is not one. */
export function readWavHeader(buf: Buffer): WavInfo | undefined {
  if (buf.length < 12 || buf.toString('latin1', 0, 4) !== 'RIFF' || buf.toString('latin1', 8, 12) !== 'WAVE') return undefined;
  let fmt: Omit<WavInfo, 'dataStart' | 'dataBytes'> | undefined;
  for (let at = 12; at + 8 <= buf.length;) {
    const id = buf.toString('latin1', at, at + 4); const size = buf.readUInt32LE(at + 4); const body = at + 8;
    if (id === 'fmt ' && size >= 16) {
      const tag = buf.readUInt16LE(body); const sub = size >= 26 ? buf.readUInt16LE(body + 24) : tag;
      fmt = { channels: buf.readUInt16LE(body + 2), rate: buf.readUInt32LE(body + 4), bits: buf.readUInt16LE(body + 14), float: tag === 3 || (tag === 0xfffe && sub === 3) };
    } else if (id === 'data' && fmt) return { ...fmt, dataStart: body, dataBytes: Math.min(size, buf.length - body) };
    at = body + size + (size % 2);
  }
  return undefined;
}

/** The peak of each channel in dBFS (-Infinity for silence). */
export function peaksDb(buf: Buffer, info: WavInfo): number[] {
  const bytes = info.bits / 8; const peak = new Array<number>(info.channels).fill(0);
  const frames = Math.floor(info.dataBytes / (bytes * info.channels));
  for (let f = 0; f < frames; f++) for (let c = 0; c < info.channels; c++) {
    const at = info.dataStart + (f * info.channels + c) * bytes; let v: number;
    if (info.float) v = info.bits === 64 ? buf.readDoubleLE(at) : buf.readFloatLE(at);
    else if (info.bits === 16) v = buf.readInt16LE(at) / 32768;
    else if (info.bits === 24) v = buf.readIntLE(at, 3) / 8388608;
    else v = buf.readInt32LE(at) / 2147483648;
    peak[c] = Math.max(peak[c] ?? 0, Math.abs(v));
  }
  return peak.map((p) => (p > 0 ? 20 * Math.log10(p) : -Infinity));
}

/** Why a take's header is not the one the run expects; empty when it is. */
export function headerFaults(info: WavInfo | undefined, want: { rate: number; bits: number; channels?: number }): string[] {
  if (!info) return ['not a WAV file (no RIFF/WAVE header with fmt and data)'];
  const out: string[] = [];
  if (info.rate !== want.rate) out.push(`sample rate ${info.rate} Hz, expected ${want.rate} Hz (a wrong interface rate, or a resample: stop the session)`);
  if (info.bits !== want.bits) out.push(`${info.bits} bits, expected ${want.bits}`);
  if (want.channels !== undefined && info.channels !== want.channels) out.push(`${info.channels} channels, expected ${want.channels} (loopback channels taken, or a mono source)`);
  return out;
}

/** Whether a process is alive (signal 0 only asks). */
function alive(pid: number): boolean { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } }

interface UnitLock { unit: string; pid: number; started: string }

/** Take the unit's lock: refused while a live process holds it, a dead holder's lock cleared. Returns the refusal, or undefined. */
export function acquire(dir: string, unit: string, pid: number, now: Date = new Date()): string | undefined {
  const file = join(dir, `${unit.replace(/[^\w.-]/g, '_')}.lock`);
  if (existsSync(file)) {
    const held = parseJson<UnitLock>(readFileSync(file, 'utf8'));
    if (held && held.pid !== pid && alive(held.pid)) return `${unit} is held by process ${held.pid} since ${held.started}: one controller of a unit at a time`;
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify({ unit, pid, started: now.toISOString() }) + '\n');
  return undefined;
}

/** Release the lock when this pid holds it. Returns the refusal when another live process does. */
export function release(dir: string, unit: string, pid: number): string | undefined {
  const file = join(dir, `${unit.replace(/[^\w.-]/g, '_')}.lock`);
  if (!existsSync(file)) return undefined;
  const held = parseJson<UnitLock>(readFileSync(file, 'utf8'));
  if (held && held.pid !== pid && alive(held.pid)) return `${unit} is held by process ${held.pid}, not ${pid}: not released`;
  unlinkSync(file);
  return undefined;
}

function flag(args: readonly string[], name: string): string | undefined { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; }

function main(args: readonly string[]): number {
  const [cmd, target] = args;
  const refuse = (lines: string[]) => { for (const l of lines) console.log(`unit-session: ${l}`); return lines.length ? 1 : 0; };
  if ((cmd === 'wav' || cmd === 'peak') && target && existsSync(target)) {
    const buf = readFileSync(resolve(target)); const info = readWavHeader(buf);
    if (cmd === 'wav') {
      const rate = Number(flag(args, 'rate')); const bits = Number(flag(args, 'bits')); const channels = flag(args, 'channels');
      if (!rate || !bits) { console.error('usage: unit-session wav <take.wav> --rate <Hz> --bits <n> [--channels <n>]'); return 2; }
      const faults = headerFaults(info, { rate, bits, ...(channels ? { channels: Number(channels) } : {}) });
      if (!faults.length) console.log(`unit-session: ${target} is ${info?.rate} Hz, ${info?.bits} bit, ${info?.channels} channels`);
      return refuse(faults);
    }
    if (!info) return refuse(['not a WAV file']);
    const peaks = peaksDb(buf, info); const top = Math.max(...peaks);
    console.log(`unit-session: peak ${top.toFixed(1)} dBFS (${peaks.map((p) => p.toFixed(1)).join(', ')})`);
    const stop = flag(args, 'stop'); const win = flag(args, 'window')?.split(',').map(Number);
    const out: string[] = [];
    if (stop !== undefined && top > Number(stop)) out.push(`peak ${top.toFixed(1)} dBFS is over the stop ${stop} dBFS: stop the run, lower the gain`);
    if (win && win.length === 2 && top < Number(win[0])) out.push(`peak ${top.toFixed(1)} dBFS is under the window ${win[0]}..${win[1]} dBFS: ${(Number(win[0]) - top).toFixed(1)} dB too quiet`);
    if (win && win.length === 2 && top > Number(win[1])) out.push(`peak ${top.toFixed(1)} dBFS is over the window ${win[0]}..${win[1]} dBFS: ${(top - Number(win[1])).toFixed(1)} dB too hot`);
    return refuse(out);
  }
  if ((cmd === 'lock' || cmd === 'unlock') && target) {
    const dir = resolve(flag(args, 'dir') ?? 'build/evidence/unit'); const pid = Number(flag(args, 'pid') ?? process.ppid);
    const why = cmd === 'lock' ? acquire(dir, target, pid) : release(dir, target, pid);
    return refuse(why ? [why] : []);
  }
  console.error('usage: unit-session wav|peak <take.wav> ... | lock|unlock <unit> [--dir <folder>] [--pid N]');
  return 2;
}

if (isMain(import.meta.url)) process.exit(main(process.argv.slice(2)));
