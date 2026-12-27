// The mock-up studio's web server (KWB-525): bound to 127.0.0.1 only, never hosted elsewhere. Every API call carries the token the
// start printed (header x-mockup-token, or ?t= for a picture), and the Host header must name this machine, so no other web page the
// browser has open can drive it. The runtime file (pid, port, token) sits beside the pictures, git-ignored, for the CLI's calls.
import { createReadStream, existsSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomBytes } from 'node:crypto';
import { extname, join } from 'node:path';
import { readState } from './mockup-state.mts';
import { placesOf } from './mockup-state.mts';
import * as r from './mockup-routes.mts';
import type { Body, Reply, Studio } from './mockup-routes.mts';
import { pageHtml } from './mockup-ui.mts';

export interface Running { port: number; token: string; url: string; close: () => Promise<void> }
export const RUNTIME = 'server.json';
const MAX_WAIT = 3600;
const TYPES: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

async function bodyOf(req: IncomingMessage): Promise<Body> {
  let text = '';
  for await (const chunk of req) { text += String(chunk); if (text.length > 2_000_000) throw new Error('body too large'); }
  if (!text) return {};
  const parsed: unknown = JSON.parse(text);
  return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Body : {};
}

function send(res: ServerResponse, reply: Reply): void {
  res.writeHead(reply.status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(reply.json));
}

/** Starts the studio for the project at `root` on `port` (0: any free port) and writes the runtime file. */
export async function startServer(opts: { root: string; port: number }): Promise<Running> {
  const { places, synth, maker } = placesOf(opts.root);
  const waiters: (() => void)[] = [];
  const studio: Studio = { root: opts.root, places, state: readState(join(opts.root, places.state), synth, maker), wake: () => { for (const w of waiters.splice(0)) w(); } };
  r.modelOf(studio);
  const token = randomBytes(16).toString('hex');
  let port = opts.port;
  let stop: () => void = () => undefined;
  let closed = false;

  /** The next queued job, waiting up to `wait` seconds for one: the CLI's `watch` ends when the page queues a job. */
  const next = async (wait: number): Promise<Reply> => {
    const deadline = Date.now() + Math.min(MAX_WAIT, Math.max(0, wait)) * 1000;
    for (;;) {
      const job = r.nextJob(studio);
      if (job || closed || Date.now() >= deadline) return { status: 200, json: { job } };
      await new Promise<void>((done) => { const t = setTimeout(done, deadline - Date.now()); waiters.push(() => { clearTimeout(t); done(); }); });
    }
  };

  const route = async (req: IncomingMessage, url: URL): Promise<Reply> => {
    const post = req.method === 'POST';
    const b = post ? await bodyOf(req) : {};
    const p = url.pathname;
    const id = /^\/api\/jobs\/([\w-]+)\/(done|fail|requeue)$/.exec(p);
    if (id) {
      if (id[2] === 'requeue') return r.requeueRoute(studio, id[1] ?? '');
      return r.doneRoute(studio, id[1] ?? '', id[2] === 'fail' ? { error: typeof b['error'] === 'string' && b['error'] ? b['error'] : 'failed' } : b);
    }
    if (!post) {
      if (p === '/api/state') return r.stateView(studio);
      if (p === '/api/page') return r.pageView(studio, url.searchParams.get('name') ?? '');
      if (p === '/api/job') return { status: 200, json: { job: studio.state.jobs.find((j) => j.id === url.searchParams.get('id')) ?? null } };
      if (p === '/api/jobs/next') return next(Number(url.searchParams.get('wait') ?? 0));
      if (p === '/api/edit-preview') return r.editPreview(studio, url.searchParams.get('page') ?? '', url.searchParams.get('section') ?? '', url.searchParams.get('change') ?? '');
      return { status: 404, json: { error: `no route ${p}` } };
    }
    const routes: Record<string, () => Reply> = {
      '/api/part': () => r.savePartRoute(studio, b), '/api/image': () => r.imageRoute(studio, b), '/api/shown': () => r.shownRoute(studio, b),
      '/api/style': () => r.pinRoute(studio, b, 'style'), '/api/base': () => r.pinRoute(studio, b, 'base'), '/api/style-file': () => r.styleFileRoute(studio, b),
      '/api/estimate': () => r.jobRoute(studio, b, 'estimate'), '/api/generate': () => r.jobRoute(studio, b, 'generate'),
      '/api/models': () => r.modelsRoute(studio, b), '/api/models/refresh': () => r.refreshModels(studio), '/api/pages/web': () => r.webPageRoute(studio, b),
      '/api/settings': () => r.settingsRoute(studio, b), '/api/stop': () => { setImmediate(stop); return { status: 200, json: { stopping: true } }; },
    };
    return routes[p]?.() ?? { status: 404, json: { error: `no route ${p}` } };
  };

  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const host = (req.headers.host ?? '').replace(/:\d+$/, '');
    if (host !== '127.0.0.1' && host !== 'localhost') { send(res, { status: 403, json: { error: 'this server answers only 127.0.0.1' } }); return; }
    if (url.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(pageHtml()); return; }
    const given = req.headers['x-mockup-token'] ?? url.searchParams.get('t');
    if (given !== token) { send(res, { status: 403, json: { error: 'no token, or the wrong one: open the address the start printed' } }); return; }
    const pic = /^\/images\/([\w.-]+)$/.exec(url.pathname);
    if (pic) {
      const file = join(r.imagesDir(studio), pic[1] ?? '');
      if (!existsSync(file)) { send(res, { status: 404, json: { error: 'no such picture' } }); return; }
      res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream' });
      createReadStream(file).pipe(res);
      return;
    }
    route(req, url).then((reply) => send(res, reply), (e: unknown) => send(res, { status: 500, json: { error: e instanceof Error ? e.message : String(e) } }));
  });
  await new Promise<void>((done) => server.listen(opts.port, '127.0.0.1', done));
  const addr = server.address();
  port = typeof addr === 'object' && addr ? addr.port : port;
  const url = `http://127.0.0.1:${port}/?t=${token}`;
  const runtime = join(r.imagesDir(studio), RUNTIME);
  mkdirSync(r.imagesDir(studio), { recursive: true });
  writeFileSync(runtime, JSON.stringify({ pid: process.pid, port, token, url, root: opts.root }));
  const close = (): Promise<void> => new Promise<void>((done) => {
    closed = true;
    studio.wake();
    rmSync(runtime, { force: true });
    server.closeAllConnections();
    server.close(() => done());
  });
  stop = () => { void close(); };
  return { port, token, url, close };
}
