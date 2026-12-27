#!/usr/bin/env node
// The mock-up studio's command (KWB-525, skill mockup-studio): a local web page for an edit layer's mock-ups, and the session's side
// of its job queue. The page never calls OpenArt: an MCP tool is called by Claude in the session, so a click queues a job, `watch`
// (run as a background job) ends when one is queued, Claude calls the OpenArt tools, and `done` posts the answer back.
//   start [--port N]          the studio in the background, bound to 127.0.0.1; prints the address to open (with its token)
//   stop | status
//   watch [--timeout S]       waits for the next job (ends by itself after S seconds, 3000 by default) and prints it as JSON
//   done <job> --credits N    a cost job's answer (openart_model_cost)
//   done <job> --url U ...    a generate job's pictures: each downloaded; or --file F [--url U] pairs, a file with its remote address
//   fail <job> "<why>"        a job that could not be done, the reason shown on the page
//   models <file.json>        OpenArt's models: [{ id, name, aspects, resolutions, qualities }] (openart_model_list, openart_model_form_get)
//   style <picture> [--url U] a picture on disk as the style picture every page attaches
//   serve [--port N]          the server in the foreground (what start runs)
// --dir <project> names the project (the working directory by default).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { join, resolve } from 'node:path';
import { isMain } from '../hooks/lib/hook-log.mts';
import { RUNTIME, startServer } from './lib/mockup-server.mts';
import { placesOf } from './lib/mockup-state.mts';

const MCP_LINE = 'The OpenArt tools are called by this Claude session. If it has no openart_* tools: `claude mcp add --transport http openart https://mcp.openart.ai/mcp`, sign in (/mcp), then restart the session or reconnect with /mcp.';
interface Runtime { pid: number; port: number; token: string; url: string }

const flag = (args: readonly string[], name: string): string | null => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] ?? null : null; };
const flags = (args: readonly string[], name: string): string[] => args.flatMap((a, i) => (a === name && args[i + 1] ? [args[i + 1] ?? ''] : []));

function runtimeOf(root: string): Runtime | null {
  const file = join(root, placesOf(root).places.images, RUNTIME);
  if (!existsSync(file)) return null;
  try { return JSON.parse(readFileSync(file, 'utf8')) as Runtime; } catch { return null; }
}

/** One call to the running studio over node's http (no client timeout: `watch` waits as long as it was told to). */
function call(rt: Runtime, path: string, body?: unknown): Promise<{ status: number; json: Record<string, unknown> }> {
  return new Promise((done, fail) => {
    const data = body === undefined ? undefined : JSON.stringify(body);
    const req = request({ host: '127.0.0.1', port: rt.port, path, method: data ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-mockup-token': rt.token } }, (res) => {
      let text = '';
      res.on('data', (c: Buffer) => { text += String(c); });
      res.on('end', () => { try { done({ status: res.statusCode ?? 0, json: JSON.parse(text || '{}') as Record<string, unknown> }); } catch (e) { fail(e instanceof Error ? e : new Error(String(e))); } });
    });
    req.on('error', fail);
    req.end(data);
  });
}

async function alive(rt: Runtime | null): Promise<boolean> {
  if (!rt) return false;
  try { return (await call(rt, '/api/state')).status === 200; } catch { return false; }
}

async function start(root: string, port: string | null, out: (l: string) => void): Promise<number> {
  const running = runtimeOf(root);
  if (await alive(running)) { out(`the studio already runs: ${running?.url ?? ''}`); out(MCP_LINE); return 0; }
  const dir = join(root, placesOf(root).places.images);
  mkdirSync(dir, { recursive: true });
  const log = openSync(join(dir, 'server.log'), 'a');
  const child = spawn(process.execPath, [process.argv[1] ?? '', 'serve', '--dir', root, '--port', port ?? '0'], { detached: true, stdio: ['ignore', log, log] });
  child.unref();
  for (let i = 0; i < 100; i++) {
    const rt = runtimeOf(root);
    if (rt && rt.pid === child.pid && await alive(rt)) {
      out(`the studio runs (pid ${rt.pid}): open ${rt.url}`);
      out(`work its queue: run \`node .claude/tools/mockup.mjs watch\` as a background job, and again after each job. ${MCP_LINE}`);
      return 0;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  out(`the studio did not start in 10 s: read ${join(dir, 'server.log')}`);
  return 1;
}

async function download(url: string, dir: string, n: number): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`download ${url}: ${res.status}`);
  const ext = /\.(png|jpe?g|webp)(?:\?|$)/i.exec(url)?.[1] ?? 'png';
  const file = join(dir, `download-${Date.now().toString(36)}-${n}.${ext}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

/** The command for `args`, its lines written to `out`; the exit code. */
export async function main(args: readonly string[], out: (line: string) => void): Promise<number> {
  const [cmd = 'status', ...rest] = args;
  const root = resolve(flag(rest, '--dir') ?? process.cwd());
  if (cmd === 'serve') {
    const s = await startServer({ root, port: Number(flag(rest, '--port') ?? 0) });
    out(`serving ${s.url}`);
    return new Promise<number>(() => undefined);
  }
  if (cmd === 'start') return start(root, flag(rest, '--port'), out);
  const rt = runtimeOf(root);
  if (!rt || !(await alive(rt))) { out(cmd === 'status' || cmd === 'stop' ? 'the studio is not running' : 'the studio is not running: start it with `node .claude/tools/mockup.mjs start`'); return cmd === 'status' || cmd === 'stop' ? 0 : 1; }
  const report = (r: { status: number; json: Record<string, unknown> }): number => { out(JSON.stringify(r.json, null, 1)); return r.status === 200 ? 0 : 1; };
  switch (cmd) {
    case 'status': out(`the studio runs (pid ${rt.pid}): ${rt.url}`); return 0;
    case 'stop': await call(rt, '/api/stop', {}); out('the studio is stopped; its state is saved'); return 0;
    case 'watch': {
      const r = await call(rt, `/api/jobs/next?wait=${Number(flag(rest, '--timeout') ?? 3000)}`);
      out(r.json['job'] ? JSON.stringify(r.json['job'], null, 1) : 'idle: no job was queued before the timeout; run watch again while the user works');
      return 0;
    }
    case 'done': {
      const id = rest[0] ?? '';
      const credits = flag(rest, '--credits');
      if (credits !== null) return report(await call(rt, `/api/jobs/${id}/done`, { credits: Number(credits) }));
      const files = flags(rest, '--file');
      const urls = flags(rest, '--url');
      const dir = join(root, placesOf(root).places.images, 'incoming');
      mkdirSync(dir, { recursive: true });
      const images = files.length ? files.map((f, i) => ({ file: resolve(f), url: urls[i] ?? null }))
        : await Promise.all(urls.map(async (u, i) => ({ file: await download(u, dir, i), url: u })));
      if (!images.length) { out('done <job> --credits N, or --url U (repeated), or --file F [--url U] pairs'); return 2; }
      return report(await call(rt, `/api/jobs/${id}/done`, { images }));
    }
    case 'fail': return report(await call(rt, `/api/jobs/${rest[0] ?? ''}/fail`, { error: rest.slice(1).filter((a) => !a.startsWith('--dir')).join(' ') || 'failed' }));
    case 'models': {
      const file = rest[0] ?? '';
      const parsed: unknown = JSON.parse(readFileSync(file === '-' ? 0 : file, 'utf8'));
      const models = Array.isArray(parsed) ? parsed : (parsed as { models?: unknown }).models;
      return report(await call(rt, '/api/models', { models }));
    }
    case 'style': return report(await call(rt, '/api/style-file', { file: resolve(rest[0] ?? ''), url: flag(rest, '--url') }));
    default: out(`no command "${cmd}": start, stop, status, watch, done, fail, models, style`); return 2;
  }
}

if (isMain(import.meta.url)) process.exitCode = await main(process.argv.slice(2), (l) => { process.stdout.write(`${l}\n`); });
