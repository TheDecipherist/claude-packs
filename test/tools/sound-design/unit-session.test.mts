// KWB-494, KWB-495, KWB-498: a take's rate and bit depth are read from its file header, its peak against the level window and the
// run's stop, and a unit has one controller at a time (a lock naming the holder; a dead holder's lock cleared). Run from an install.
import { spawn } from 'node:child_process';
import { assert, fresh, join, mkdirSync, readFileSync, run, spawnSync, test, writeFileSync } from '../../kit-cli.mts';
import { fixture } from '../../fixtures/installs.mts';

const INSTALL = fixture('synth-creator');
run(INSTALL, 'add', 'sound-design');
const TOOL = join(INSTALL, '.claude/tools/unit-session.mjs');
const tool = (...a: string[]) => spawnSync('node', [TOOL, ...a], { encoding: 'utf8' });

/** A 24-bit stereo WAV of `frames` frames whose both channels hold the constant `level` (0..1). */
function wav(rate: number, bits: 16 | 24, channels: number, level: number, frames = 64): Buffer {
  const bytes = bits / 8; const data = Buffer.alloc(frames * channels * bytes);
  for (let i = 0; i < frames * channels; i++) {
    const v = Math.round(level * (2 ** (bits - 1) - 1));
    if (bits === 16) data.writeInt16LE(v, i * 2); else data.writeIntLE(v, i * 3, 3);
  }
  const head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(channels, 22); head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * channels * bytes, 28); head.writeUInt16LE(channels * bytes, 32); head.writeUInt16LE(bits, 34);
  head.write('data', 36); head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}
function take(buf: Buffer): string { const f = join(fresh('take-'), 'take.wav'); writeFileSync(f, buf); return f; }

test('a take at the expected rate and depth passes; a 48 kHz take is refused naming both rates', () => {
  assert.equal(tool('wav', take(wav(44100, 24, 2, 0.1)), '--rate', '44100', '--bits', '24', '--channels', '2').status, 0);
  const bad = tool('wav', take(wav(48000, 24, 2, 0.1)), '--rate', '44100', '--bits', '24');
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /sample rate 48000 Hz, expected 44100 Hz/);
});

test('a wrong bit depth, a wrong channel count and a file that is not a WAV are each refused', () => {
  assert.match(tool('wav', take(wav(44100, 16, 2, 0.1)), '--rate', '44100', '--bits', '24').stdout, /16 bits, expected 24/);
  assert.match(tool('wav', take(wav(44100, 24, 1, 0.1)), '--rate', '44100', '--bits', '24', '--channels', '2').stdout, /1 channels, expected 2/);
  assert.match(tool('wav', take(Buffer.from('not a wav file at all')), '--rate', '44100', '--bits', '24').stdout, /not a WAV file/);
});

test('peak: inside the window passes; a hot take is told how far; over the stop names the stop; a quiet one is told too', () => {
  const ok = tool('peak', take(wav(44100, 24, 2, 0.3)), '--window', '-12,-9', '--stop', '-6'); // 0.3 = -10.5 dBFS
  assert.equal(ok.status, 0, ok.stdout); assert.match(ok.stdout, /peak -10\.5 dBFS/);
  const hot = tool('peak', take(wav(44100, 24, 2, 0.7)), '--window', '-12,-9', '--stop', '-6'); // -3.1 dBFS
  assert.equal(hot.status, 1); assert.match(hot.stdout, /over the stop -6 dBFS/); assert.match(hot.stdout, /too hot/);
  assert.match(tool('peak', take(wav(44100, 24, 2, 0.05)), '--window', '-12,-9').stdout, /too quiet/);
});

test('lock: a second live holder is refused naming the first; a stale lock is cleared; unlock frees it', async () => {
  const dir = fresh('lock-'); mkdirSync(dir, { recursive: true });
  const live = spawn('node', ['-e', 'setTimeout(()=>{},20000)']); // a live process to be the first controller
  try {
    assert.equal(tool('lock', 'an1x', '--dir', dir, '--pid', String(live.pid)).status, 0);
    const second = tool('lock', 'an1x', '--dir', dir, '--pid', String(process.pid));
    assert.equal(second.status, 1); assert.match(second.stdout, new RegExp(`held by process ${live.pid}`));
    assert.equal(tool('unlock', 'an1x', '--dir', dir, '--pid', String(process.pid)).status, 1, 'not the holder: not released');
    assert.equal(tool('unlock', 'an1x', '--dir', dir, '--pid', String(live.pid)).status, 0);
    assert.equal(tool('lock', 'an1x', '--dir', dir, '--pid', String(process.pid)).status, 0);
  } finally { live.kill(); }
  await new Promise((r) => live.once('exit', r));
  // the first holder is dead now: a lock it left is found by its pid and cleared
  writeFileSync(join(dir, 'other.lock'), JSON.stringify({ unit: 'other', pid: live.pid, started: 'x' }));
  assert.equal(tool('lock', 'other', '--dir', dir, '--pid', String(process.pid)).status, 0);
  assert.equal(JSON.parse(readFileSync(join(dir, 'other.lock'), 'utf8')).pid, process.pid);
});

test('no subcommand: exit 2', () => { assert.equal(tool().status, 2); });
