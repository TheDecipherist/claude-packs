// The mock-up studio's command (KWB-525), run from an install as a project runs it: `start` leaves the server running in the
// background and prints its address; `watch` ends by itself with the next job, or says idle at its timeout; `done` answers a cost
// and posts a picture, which the state keeps with its prompt; `stop` ends the server.
import { assert, join, put, readFileSync, spawnSync, test, writeFileSync } from '../../kit-cli.mts';
import { fixture } from '../../fixtures/installs.mts';
import { CENSUS, PAGES, SHAPE } from './mockup-rig.mts';

const MODELS = [{ id: 'nano-banana-3', name: 'Nano Banana 3', aspects: ['16:9', '9:16'], resolutions: ['2K', '4K'], qualities: [] }];

test('start, watch, done and stop carry a job from the page to the session and the picture back', async () => {
  const dir = fixture('audio-core');
  put(join(dir, 'docs/editor/census.md'), CENSUS);
  put(join(dir, 'docs/editor/pages.md'), PAGES);
  put(join(dir, 'design/shape.json'), SHAPE);
  const tool = (...args: string[]) => spawnSync('node', [join(dir, '.claude/tools/mockup.mjs'), ...args, '--dir', dir], { encoding: 'utf8', timeout: 30_000 });
  const started = tool('start');
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(started.stdout, /open http:\/\/127\.0\.0\.1:\d+\/\?t=[0-9a-f]{32}/);
  assert.match(started.stdout, /claude mcp add --transport http openart https:\/\/mcp\.openart\.ai\/mcp/);
  try {
    const rt = JSON.parse(readFileSync(join(dir, 'design/reference/mockup/server.json'), 'utf8')) as { port: number; token: string };
    const post = async (path: string, body: unknown) => (await fetch(`http://127.0.0.1:${rt.port}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-mockup-token': rt.token }, body: JSON.stringify(body) })).json() as Promise<Record<string, unknown>>;
    assert.match(tool('watch', '--timeout', '1').stdout, /^idle/);
    const models = join(dir, 'models.json');
    writeFileSync(models, JSON.stringify(MODELS));
    assert.equal(tool('models', models).status, 0);
    await post('/api/estimate', { page: 'VOICE SOUND' });
    const cost = JSON.parse(tool('watch', '--timeout', '5').stdout) as { id: string; type: string; settings: { model: string; resolution: string } };
    assert.equal(cost.type, 'cost');
    assert.deepEqual([cost.settings.model, cost.settings.resolution], ['nano-banana-3', '4K']);
    assert.equal(tool('done', cost.id, '--credits', '60').status, 0);
    const gen = await post('/api/generate', { page: 'VOICE SOUND', confirmCredits: 60 });
    assert.ok(gen['job'], JSON.stringify(gen));
    const job = JSON.parse(tool('watch', '--timeout', '5').stdout) as { id: string; type: string; prompt: string };
    assert.equal(job.type, 'generate');
    const pic = join(dir, 'result.png');
    writeFileSync(pic, Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    const done = tool('done', job.id, '--file', pic, '--url', 'https://cdn.example/r.png');
    assert.equal(done.status, 0, done.stdout);
    const state = JSON.parse(readFileSync(join(dir, 'docs/editor/mockup.json'), 'utf8')) as { images: { prompt: string; url: string; credits: number }[] };
    assert.equal(state.images[0]?.prompt, job.prompt);
    assert.equal(state.images[0]?.url, 'https://cdn.example/r.png');
    assert.equal(state.images[0]?.credits, 60);
  } finally {
    assert.match(tool('stop').stdout, /stopped/);
  }
  assert.match(tool('status').stdout, /not running/);
});
