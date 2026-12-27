// The mock-up studio's server and its job queue (KWB-525). The server answers only 127.0.0.1 with its token; the page list and the
// approve/decline state are saved in the project's state file. A click never spends credits unseen: a generation is refused until
// the session has answered a cost job for the same settings. The session's side is played by a stub generator: it takes each job
// through the same routes the CLI uses and posts a picture back; each picture is kept with its exact prompt, settings and references.
import { request } from 'node:http';
import { assert, existsSync, join, readFileSync, test, writeFileSync } from '../../kit-cli.mts';
import { startServer } from '../../../packs/audio-core/tools/lib/mockup-server.mts';
import type { Running } from '../../../packs/audio-core/tools/lib/mockup-server.mts';
import { project } from './mockup-rig.mts';

type Json = Record<string, unknown>;
const call = async (s: Running, path: string, body?: Json, opts: { token?: string } = {}): Promise<{ status: number; json: Json }> => {
  const res = await fetch(`http://127.0.0.1:${s.port}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', 'x-mockup-token': opts.token ?? s.token },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { status: res.status, json: await res.json() as Json };
};
const MODELS = [
  { id: 'nano-banana-2', name: 'Nano Banana 2', aspects: ['1:1', '16:9', '9:16'], resolutions: ['1K', '2K'], qualities: [] },
  { id: 'nano-banana-pro', name: 'Nano Banana Pro', aspects: ['16:9', '9:16'], resolutions: ['1K', '2K', '4K'], qualities: [] },
  { id: 'nano-banana-3', name: 'Nano Banana 3', aspects: ['1:1', '16:9', '9:16'], resolutions: ['1K', '2K', '4K'], qualities: ['standard', 'high'] },
  { id: 'flux-pro', name: 'Flux Pro', aspects: ['16:9'], resolutions: ['1K'], qualities: [] },
];
/** The stub generator: the next job, answered as the session would: a cost, or one picture written to disk. */
async function stub(s: Running, dir: string, credits = 40): Promise<Json> {
  const next = await call(s, '/api/jobs/next?wait=2');
  const job = next.json['job'] as Json;
  assert.ok(job, `a job is queued: ${JSON.stringify(next.json)}`);
  if (job['type'] === 'cost') await call(s, `/api/jobs/${String(job['id'])}/done`, { credits });
  else {
    const file = join(dir, `out-${String(job['id'])}.png`);
    writeFileSync(file, Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    await call(s, `/api/jobs/${String(job['id'])}/done`, { images: [{ file, url: `https://cdn.example/${String(job['id'])}.png` }] });
  }
  return job;
}

test('the server answers only with its token and only as 127.0.0.1, and lists the pages', async () => {
  const dir = project();
  const s = await startServer({ root: dir, port: 0 });
  try {
    assert.equal((await call(s, '/api/state', undefined, { token: 'wrong' })).status, 403);
    const rebound = await new Promise<number>((done, fail) => {
      const req = request({ host: '127.0.0.1', port: s.port, path: '/api/state', headers: { host: 'evil.example', 'x-mockup-token': s.token } }, (res) => { res.resume(); done(res.statusCode ?? 0); });
      req.on('error', fail);
      req.end();
    });
    assert.equal(rebound, 403, 'a page on another host name (DNS rebinding) is refused, token or not');
    const st = await call(s, '/api/state');
    assert.equal(st.status, 200);
    assert.deepEqual((st.json['pages'] as Json[]).map((p) => p['name']), ['VOICE SOUND', 'VOICE COMMON']);
    const html = await fetch(`http://127.0.0.1:${s.port}/`);
    assert.match(await html.text(), /<title>Mock-up studio/);
  } finally { await s.close(); }
});

test('a generation is refused until its cost is known; the queue carries the job to the stub and the picture back with its prompt', async () => {
  const dir = project();
  const s = await startServer({ root: dir, port: 0 });
  try {
    await call(s, '/api/models', { models: MODELS });
    const st = await call(s, '/api/state');
    assert.deepEqual(st.json['defaults'], { edit: { model: 'nano-banana-3', aspect: '16:9', resolution: '4K', quality: 'high' }, web: { model: 'nano-banana-3', aspect: '9:16', resolution: '2K', quality: 'high' } });
    const want = { page: 'VOICE SOUND', mode: 'page' };
    assert.equal((await call(s, '/api/generate', { ...want, confirmCredits: 40 })).status, 409, 'no estimate yet');
    const est = await call(s, '/api/estimate', want);
    assert.ok(est.json['job'], 'the cost is asked of the session');
    const costJob = await stub(s, dir, 40);
    assert.equal(costJob['type'], 'cost');
    assert.equal((costJob['settings'] as Json)['model'], 'nano-banana-3');
    assert.deepEqual((await call(s, '/api/estimate', want)).json['credits'], 40, 'cached for the same settings');
    assert.equal((await call(s, '/api/generate', { ...want, confirmCredits: 12 })).status, 409, 'a confirmation for another cost');
    const gen = await call(s, '/api/generate', { ...want, confirmCredits: 40 });
    assert.equal(gen.status, 200);
    const job = await stub(s, dir);
    const page = await call(s, '/api/page?name=VOICE%20SOUND');
    assert.equal(job['prompt'], page.json['prompt'], 'the job carries the assembled prompt');
    assert.ok(readFileSync(join(dir, 'docs/editor/prompts/mockup/voice-sound.md'), 'utf8').includes(String(page.json['prompt'])), 'the prompt shown is saved in the project first');
    assert.equal(job['action'], 'text2image');
    assert.deepEqual(job['references'], []);
    const images = page.json['images'] as Json[];
    assert.equal(images.length, 1);
    assert.equal(images[0]?.['prompt'], job['prompt']);
    assert.equal(images[0]?.['status'], 'pending');
    assert.ok(existsSync(join(dir, 'design/reference/mockup', String(images[0]?.['file']))), 'the picture is kept in the git-ignored references');
  } finally { await s.close(); }
});

test('approve and decline are saved; the approved style picture is attached to the next page and the base to an edit', async () => {
  const dir = project();
  const s = await startServer({ root: dir, port: 0 });
  try {
    await call(s, '/api/models', { models: MODELS });
    const make = async (body: Json): Promise<Json> => {
      if (!(await call(s, '/api/estimate', body)).json['credits']) await stub(s, dir);
      assert.equal((await call(s, '/api/generate', { ...body, confirmCredits: 40 })).status, 200);
      return stub(s, dir);
    };
    await make({ page: 'VOICE SOUND', mode: 'page' });
    const first = ((await call(s, '/api/page?name=VOICE%20SOUND')).json['images'] as Json[])[0] ?? assert.fail('no image');
    await call(s, '/api/image', { id: first['id'], status: 'approved' });
    await call(s, '/api/style', { id: first['id'] });
    await call(s, '/api/base', { page: 'VOICE SOUND', id: first['id'] });
    const saved = JSON.parse(readFileSync(join(dir, 'docs/editor/mockup.json'), 'utf8')) as { images: Json[]; style: string; bases: Json };
    assert.equal(saved.images[0]?.['status'], 'approved');
    assert.equal(saved.style, first['id']);
    const next = await make({ page: 'VOICE COMMON', mode: 'page' });
    const refs = next['references'] as Json[];
    assert.equal(refs.length, 1, 'one reference image per prompt');
    assert.equal(refs[0]?.['role'], 'style');
    assert.equal(refs[0]?.['image'], first['id']);
    assert.equal(refs[0]?.['file'], join(dir, 'design/reference/mockup', String(first['file'])));
    assert.equal(refs[0]?.['url'], first['url'], 'the remote address OpenArt gave the picture, to attach it again');
    const edit = await make({ page: 'VOICE SOUND', mode: 'edit', section: 'FLT Type', change: 'The three knobs are each a little larger.' });
    assert.equal(edit['action'], 'image2image');
    assert.deepEqual((edit['references'] as Json[]).map((r) => [r['role'], r['image']]), [['base', first['id']]]);
    assert.match(String(edit['prompt']), /Change ONLY the section headed "FLT Type"/);
    const pics = (await call(s, '/api/page?name=VOICE%20SOUND')).json['images'] as Json[];
    const edited = pics.find((p) => p['parent'] === first['id']) ?? assert.fail('the edit records its base');
    await call(s, '/api/image', { id: edited['id'], status: 'declined' });
    const again = JSON.parse(readFileSync(join(dir, 'docs/editor/mockup.json'), 'utf8')) as { images: Json[] };
    assert.equal(again.images.find((i) => i['id'] === edited['id'])?.['status'], 'declined');
  } finally { await s.close(); }
});

test('a section prompt saved through the server is a new version and comes back with its checks', async () => {
  const dir = project();
  const s = await startServer({ root: dir, port: 0 });
  try {
    const r = await call(s, '/api/part', { page: 'VOICE SOUND', part: 'main', text: '- "FLT Type": knob "CUTOFF", knob "Super Morph".', note: 'plant' });
    assert.equal(r.status, 200);
    assert.ok((r.json['faults'] as Json[]).some((f) => f['check'] === 'invented-label'));
    const saved = JSON.parse(readFileSync(join(dir, 'docs/editor/mockup.json'), 'utf8')) as { parts: { pages: Record<string, Record<string, Json[]>> } };
    assert.equal(saved.parts.pages['VOICE SOUND']?.['main']?.length, 2, 'the seed and the edit, both kept');
  } finally { await s.close(); }
});

test('a models job asked for in the page is closed when the session posts the models', async () => {
  const dir = project();
  const s = await startServer({ root: dir, port: 0 });
  try {
    const asked = await call(s, '/api/models/refresh', {});
    assert.equal((asked.json['job'] as Json)['type'], 'models');
    assert.equal(((await call(s, '/api/state')).json['open'] as Json[]).length, 1);
    await call(s, '/api/models', { models: MODELS });
    assert.deepEqual((await call(s, '/api/state')).json['open'], []);
  } finally { await s.close(); }
});
