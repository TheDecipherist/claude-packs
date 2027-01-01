// The selftest of parallel-waits: in every language checked, a breach refused, the same marked `in turn: <why>` passing, a
// dependent pair passing, and an existing wait left as it is; then the commands. Rows for a language whose parser this
// machine lacks expect a pass (that language is not judged here), so the selftest says what holds on this machine.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { goFound } from './machine.mts';
import { bashOf, editOf, runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './selftest.mts';
import type { VerdictRow } from './types.d.mts';

const JS_LOOP = 'for (const f of files) {\n  const t = await read(f);\n  out.push(t);\n}\n';
const JS_ROW = 'const a = await getA(id);\nconst b = await getB(id);\n';
const PY_LOOP = 'import subprocess\nfor f in files:\n    subprocess.run(["judge", f], check=True)\n';
const PY_ROW = 'import subprocess\na = subprocess.check_output(["x"])\nb = subprocess.check_output(["y"])\n';
const GO_HEAD = 'package p\n\nimport (\n\t"os/exec"\n\t"testing"\n)\n\n';
const GO_LOOP = `${GO_HEAD}func f(xs []string) {\n\tfor _, x := range xs {\n\t\texec.Command("judge", x).Run()\n\t}\n}\n`;
const GO_TEST = `${GO_HEAD}func TestA(t *testing.T) {\n\tif len("a") != 1 {\n\t\tt.Fatal("a")\n\t}\n}\n`;
const SH_LOOP = '#!/usr/bin/env bash\nset -euo pipefail\nfor f in tests/*.py; do\n  python3 tools/judge.py "$f"\ndone\n';
const marked = (marker: string, text: string, at: string): string => text.replace(at, `${marker} in turn: order matters\n${at}`);

export function parallelWaitsSelftest(hookUrl: string): number {
  const hookFile = fileURLToPath(hookUrl);
  const dir = scratchProject({ 'src/old.ts': JS_LOOP });
  const before = snapshot(dir);
  const run = (rel: string, text: string): number | null => runHook(hookFile, dir, writeOf(join(dir, rel), text)).status;
  const sh = (cmd: string): number | null => runHook(hookFile, dir, bashOf(cmd)).status;
  const py = spawnSync('python3', ['-I', '-c', 'pass']).status === 0 ? 2 : 0;
  const go = goFound(process.env) === null ? 0 : 2;
  // the advice names the governor's share, never every core (KWB-695)
  const advice = (cmd: string): string => runHook(hookFile, dir, bashOf(cmd)).stderr;
  const said = advice('for f in a.py b.py; do python3 tools/j.py "$f"; done') + advice('ctest --test-dir build -R unit');
  const rows: VerdictRow[] = [
    ['KWB-695: the advice runs a loop at the governor\'s share', said.includes('xargs -P "$CLAUDE_PACKS_TEST_CORES"'), true],
    ['KWB-695: the advice names governed, which gives the share', said.includes('governed.mjs'), true],
    ['KWB-695: the advice never names every core', said.includes('nproc'), false],
    ['JS: an await in a for loop', run('src/a.ts', JS_LOOP), 2],
    ['JS: the loop marked in turn', run('src/a.ts', marked('//', JS_LOOP, 'for (')), 0],
    ['JS: for await over a stream', run('src/a.ts', 'for await (const c of stream) {\n  await handle(c);\n}\n'), 0],
    ['JS: a loop that carries its cursor', run('src/a.ts', 'for (const p of pages) {\n  cursor = await next(cursor);\n}\n'), 0],
    ['JS: a blocking spawnSync per item', run('src/a.mjs', 'for (const f of fs) spawnSync("node", [f]);\n'), 2],
    ['JS: two independent awaits in a row', run('src/b.ts', JS_ROW), 2],
    ['JS: the second reads the first', run('src/b.ts', 'const a = await getA(id);\nconst b = await getB(a.id);\n'), 0],
    ['JS: the row marked in turn', run('src/b.ts', marked('//', JS_ROW, 'const b')), 0],
    ['JS: an edit beside an existing loop adds no wait', runHook(hookFile, dir, editOf(join(dir, 'src/old.ts'), 'out.push(t);', 'out.push(t.trim());')).status, 0],
    ['Python: a subprocess per item', run('tools/j.py', PY_LOOP), py],
    ['Python: the loop marked in turn', run('tools/j.py', marked('#', PY_LOOP, 'for f')), 0],
    ['Python: two independent subprocesses in a row', run('tools/k.py', PY_ROW), py],
    ['Python: the second reads the first', run('tools/k.py', PY_ROW.replace('["y"]', '["y", a]')), 0],
    ['Python: a while loop (a poll)', run('tools/w.py', 'import subprocess\nwhile True:\n    subprocess.run(["x"])\n'), 0],
    ['Go: a blocking exec per item', run('cmd/j.go', GO_LOOP), go],
    ['Go: the loop marked in turn', run('cmd/j.go', marked('\t//', GO_LOOP, '\tfor _')), 0],
    ['Go: a goroutine per item', run('cmd/j.go', GO_LOOP.replace('\t\texec.', '\t\tgo exec.')), 0],
    ['Go: a test with no t.Parallel()', run('cmd/a_test.go', GO_TEST), go],
    ['Go: the test calls t.Parallel()', run('cmd/a_test.go', GO_TEST.replace('{\n\tif', '{\n\tt.Parallel()\n\tif')), 0],
    ['shell: a script runs a judge per file in turn', run('tools/all.sh', SH_LOOP), 2],
    ['shell: the same loop with & and wait', run('tools/all.sh', SH_LOOP.replace('"$f"\n', '"$f" &\n').concat('wait\n')), 0],
    ['command: a loop of judges in turn', sh('for f in a.py b.py; do python3 tools/j.py "$f"; done'), 2],
    ['command: pytest on two files with no -n', sh('python3 -m pytest tests/test_a.py tests/test_b.py -q'), 2],
    ['command: pytest -n auto', sh('python3 -m pytest -n auto tests/test_a.py tests/test_b.py'), 0],
    ['command: ctest with no -j', sh('ctest --test-dir build -R unit'), 2],
    ['command: ctest only asked its version', sh('ctest --version'), 0],
    ['command: a heredoc that closes on the last line', sh("cat >> notes.md <<'E'\ntext\nE"), 0],
    ['command: ctest -j 8', sh('ctest --test-dir build -j 8'), 0],
    ['command: cmake --build with no jobs flag', sh('cmake --build build --target app'), 2],
    ['command: go test -p 1', sh('go test -p 1 ./...'), 2],
    ['command: marked in turn', sh('ctest --test-dir build # in turn: the timing test measures one core'), 0],
    ['command: the words in a commit message', sh('git commit -m "ctest and cmake --build" -- a.txt'), 0],
    ['a doc that shows a loop is not code', run('docs/howto.md', JS_LOOP), 0],
    ['a judge writes no file (the write trap)', writtenSince(dir, before).join(','), ''],
  ];
  return verdicts('parallel-waits', rows);
}
