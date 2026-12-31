// waits-scan (KWB-689): the waits a project already holds, listed by file and line; a marked one is left out, and a
// language with no reader is not read.
import { KIT, assert, fresh, join, spawnSync, test, writeFileSync, mkdirSync } from '../../kit-cli.mts';

const TOOL = join(KIT, 'packs/base/tools/waits-scan.mjs');

test('the scan lists an open wait and leaves out a marked one', () => {
  const dir = fresh('waits-scan-');
  mkdirSync(join(dir, 'src'), { recursive: true });
  writeFileSync(join(dir, 'src/a.ts'), 'for (const f of files) {\n  await read(f);\n}\n');
  writeFileSync(join(dir, 'src/b.ts'), '// in turn: each read sees the last write\nfor (const f of files) {\n  await read(f);\n}\n');
  writeFileSync(join(dir, 'notes.txt'), 'for (const f of files) { await read(f); }\n');
  for (const args of [['init', '-q'], ['add', '.']]) spawnSync('git', args, { cwd: dir });   // in turn: init, then add
  const r = spawnSync('node', [TOOL, '--dir', dir], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^src\/a\.ts:\n {2}line 1 \(loop\)/m);
  assert.doesNotMatch(r.stdout, /src\/b\.ts|notes\.txt/);
  assert.match(r.stdout, /^1 open waits: JavaScript and TypeScript loop 1$/m);
});
