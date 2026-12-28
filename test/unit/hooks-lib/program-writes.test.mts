// program-writes.mts: the files an inline program writes, by any route (KWB-8); languages.mts and content.mts rows.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scriptOf } from '../../../packs/base/hooks/lib/script-writes.mts';
import { programOf, programWrites } from '../../../packs/base/hooks/lib/program-writes.mts';
import { ALL_CODE, languageNamed, languageOf } from '../../../packs/base/hooks/lib/languages.mts';
import { isContent } from '../../../packs/base/hooks/lib/content.mts';

const at = (p: string): string => (p.startsWith('/') ? p : `/proj/${p}`);
const none = (): string | null => null;

test('programOf: inline programs only; a script file or -m is null', () => {
  assert.deepEqual(programOf('python3', ['-c', 'x=1'], null), { lang: 'python', code: 'x=1', argv: ['-c'] });
  assert.deepEqual(programOf('node', ['-'], 'y'), { lang: 'node', code: 'y', argv: ['node', '-'] });
  assert.equal(programOf('python3', ['tools/x.py'], null), null);
  assert.equal(programOf('python3', ['-m', 'mod'], null), null);
  assert.equal(programOf('ls', [], null), null);
});

test('programWrites: a literal write, a read is none, Path.home() comes from the parameter', () => {
  const w = programWrites({ lang: 'python', code: "open('a.txt','w').write('hi')" }, at, none);
  assert.deepEqual(w, [{ path: '/proj/a.txt', op: 'write', content: 'hi' }]);
  assert.deepEqual(programWrites({ lang: 'python', code: "open('a.txt').read()" }, at, none), []);
  const h = programWrites({ lang: 'python', code: "Path.home().joinpath('x') if 0 else None\nopen(Path.home() / 'n.txt', 'w').write('z')" }, at, none, '/h');
  assert.equal(h[0]?.path, '/h/n.txt');
  const unknown = programWrites({ lang: 'python', code: "open(Path.home() / 'sub/n.txt', 'w').write('z')" }, at, none)[0];
  assert.equal(unknown?.named, true);
});

test('programWrites: an unresolvable path makes the named literals writes of unknown content (planted wrong input)', () => {
  const w = programWrites({ lang: 'node', code: "writeFileSync(dir + name, 'x'); const p = 'src/a.js'" }, at, none);
  assert.ok(w.some((x) => x.path === '/proj/src/a.js' && x.named === true && x.content === null));
});

test('languages and content', () => {
  assert.equal(languageOf('.mts')?.name, 'js');
  assert.equal(languageOf('.pyi')?.name, 'python');
  assert.equal(languageOf('.zzz'), null);
  assert.equal(languageNamed('rust')?.name, 'rust');
  assert.ok(ALL_CODE.has('.kts') && ALL_CODE.has('.dart'));
  assert.equal(isContent('blog/post.md'), true);
  assert.equal(isContent('src/blog/page.tsx'), false);
  assert.equal(isContent('docs/a.md', { guards: { content: ['docs/**'] } }), true);
});

test('programWrites: a write whose path did not resolve leaves an earlier write alone (KWB-177)', () => {
  const w = programWrites({ lang: 'python', code: "open('a.txt','w').write('x')\nopen(dyn + '.txt','w').write('y')" }, at, none);
  assert.equal(w.find((r) => r.path === '/proj/a.txt')?.content, 'x');
});

// KWB-next (2026-11-21): python's str.replace(old, new, 1) was read as replace-all (the count, a number, evaluated to nothing), so a
// one-row edit of a 51 KB bug log reached the hooks as the whole log changed: judged as a different text, and every window lost
test('a python replace with a literal count replaces that many, as python does; with no count, every one', () => {
  const read = (p: string): string | null => (p === '/proj/log.md' ? 'b1 b2 b3 b4' : null);
  const edit = (args: string): string | undefined =>
    programWrites({ lang: 'python', code: `p='log.md'; s=open(p).read()\ns=s.replace(${args})\nopen(p,'w').write(s)` }, at, read)[0]?.content ?? undefined;
  assert.equal(edit("'b','z',1"), 'z1 b2 b3 b4');
  assert.equal(edit("'b', 'z', 2"), 'z1 z2 b3 b4');
  assert.equal(edit("'b','z'"), 'z1 z2 z3 z4');
});

// KWB-next (2026-11-21): a program whose write target the reader cannot resolve has its path-like literals added as writes; '/15', a
// substring test for ctest's "15/15" lines, was taken for a file at the root, and stay-inside stopped the session (supernova2_monitor WB-46)
test('a literal with no letter is no file a program writes; a named path still is', () => {
  const code = (lit: string): string => `import sys\nk = '${lit}'\np = sys.argv[1]\nopen(p, 'w').write('a')`;
  assert.deepEqual(programWrites({ lang: 'python', code: code('/15') }, at, none).map((w) => w.path), []);
  assert.deepEqual(programWrites({ lang: 'python', code: code('3/4') }, at, none).map((w) => w.path), []);
  assert.deepEqual(programWrites({ lang: 'python', code: code('/tmp/out.csv') }, at, none).map((w) => w.path), ['/tmp/out.csv'], 'still guessed');
});

// KWB-431 (2026-12-07): an agent's script opened the evidence file for writing; a redirect onto it was refused. The path the command
// hands the program is read as the program reads it (sys.argv, process.argv, $ARGV), so the write is known, not guessed.
test('KWB-431: the words a command gives a program are its argv, and a path taken from one is a write of that path', () => {
  const given = programOf('python3', ['-', 'build/evidence/a/r.json'], "import sys\nopen(sys.argv[1], 'w').write('x')");
  assert.deepEqual(given?.argv, ['-', 'build/evidence/a/r.json']);
  assert.deepEqual(programWrites(given ?? { lang: 'python', code: '' }, at, none).map((w) => [w.path, w.named]), [['/proj/build/evidence/a/r.json', undefined]]);
  const node = programWrites({ lang: 'node', code: "fs.writeFileSync(process.argv[2], 'x')", argv: ['node', 'x.mjs', 'out.txt'] }, at, none);
  assert.deepEqual(node.map((w) => w.path), ['/proj/out.txt']);
  const perl = programWrites({ lang: 'perl', code: "open(my $f, '>', $ARGV[0]); print $f 'x';", argv: ['o.txt'] }, at, none);
  assert.deepEqual(perl.map((w) => w.path), ['/proj/o.txt']);
  // planted: with no argv the same program's path is unknown, which is what let the write pass
  assert.deepEqual(programWrites({ lang: 'python', code: "import sys\nopen(sys.argv[1], 'w').write('x')" }, at, none), []);
});

test('KWB-431: a script file is read with its words as argv; an inline program, a module and a plain command are not scripts', () => {
  const files: Record<string, string> = { '/proj/tools/x.py': "import sys\nopen(sys.argv[1], 'w').write('x')\n", '/proj/run.sh': '#!/bin/sh\necho x > a.txt\n', '/proj/bin/tool': '#!/usr/bin/env python3\nprint(1)\n' };
  const read = (p: string): string | null => files[p] ?? null;
  const py = scriptOf('python3', ['tools/x.py', 'o.json'], at, read);
  assert.deepEqual([py?.kind, py?.argv], ['python', ['tools/x.py', 'o.json']]);
  assert.deepEqual(programWrites({ lang: 'python', code: py?.code ?? '', argv: py?.argv ?? [] }, at, none).map((w) => w.path), ['/proj/o.json']);
  assert.equal(scriptOf('sh', ['run.sh'], at, read)?.kind, 'sh');
  assert.equal(scriptOf('bin/tool', [], at, read)?.kind, 'python', 'by its shebang');
  assert.equal(scriptOf('python3', ['-c', 'x=1'], at, read), null);
  assert.equal(scriptOf('python3', ['-m', 'mod'], at, read), null);
  assert.equal(scriptOf('python3', ['missing.py'], at, read), null);
  assert.equal(scriptOf('ls', ['-la'], at, read), null);
});

// vsynthgt KF-1574 (2026-12-04; held by the KWB-430 fix): a literal a text is only searched for ('x.h' not in s) was named a write; folder-law refused
// a header that already existed in src/app/editor/, read as a new file at the project's root. A named path used as a path still is.
test('a literal only searched for names no file; a named path still does', () => {
  const sub = "def sub(p, old, new):\n    s=open(p).read(); open(p,'w').write(s.replace(old,new,1))\n";
  const writes = (body: string): string[] => programWrites({ lang: 'python', code: sub + body }, at, none).map((w) => w.path);
  assert.deepEqual(writes("s=open('src/a.cpp').read()\nif 'b.h' not in s:\n    sub('src/a.cpp','x','y')"), []);
  assert.deepEqual(writes("s=open('src/a.cpp').read()\nif s.endswith('b.h'):\n    sub('src/a.cpp','x','y')"), []);
  assert.deepEqual(writes("s=open('src/a.cpp').read()\nif 'b.h' in s:\n    sub('src/c.h','x','y')"), ['/proj/src/c.h'], 'still guessed');
  // KWB-504: where the file is there (an existing header in the project), the bare-word rule of KWB-430 lets it through; the search does not
  const present = (): string | null => 'x';
  const body = "s=open('src/a.cpp').read()\nif 'b.h' not in s:\n    sub('src/a.cpp','x','y')";
  assert.deepEqual(programWrites({ lang: 'python', code: sub + body }, at, present).map((w) => w.path), []);
});

// KWB-312: a header was written through `p = '...'` and the program read as writing nothing.
test('a path held in a variable is the file written, however it is opened', () => {
  const writes = (code: string): string[] => programWrites({ lang: 'python', code }, at, none).map((w) => w.path);
  assert.deepEqual(writes("p='tests/a.h'\ns=open(p).read()\nopen(p,'w').write(s.replace('a','b'))"), ['/proj/tests/a.h']);
  assert.deepEqual(writes("p='tests/a.h'\nwith open(p, 'w') as f:\n  f.write('x')"), ['/proj/tests/a.h']);
  assert.deepEqual(writes("from pathlib import Path\np=Path('tests/a.h')\np.write_text('x')"), ['/proj/tests/a.h']);
});

// KWB-517 (yamaha_an1x KF-29, KF-57): a path a report only lists is no write, where another write's own path cannot be resolved.
test('a literal in a list the program records is no write; one that feeds the unresolved path still is', () => {
  const writes = (code: string): string[] => programWrites({ lang: 'python', code }, at, none).map((w) => w.path);
  const listed = "import json\nout = pick_output()\ndoc = {'side_by_sides': ['build/evidence/run.md']}\nwith open(out, 'w') as f:\n    json.dump(doc, f)";
  assert.deepEqual(writes(listed), [], 'listed, not written');
  assert.deepEqual(writes("(keep / 'a.md').write_text(x)\nsides = ['build/evidence/run.md']"), []);
  assert.deepEqual(writes("for name in ['build/evidence/run.md']:\n    open(name, 'w').write('x')"), ['/proj/build/evidence/run.md'], 'a loop over it');
  assert.deepEqual(writes("target = base() + 'build/evidence/run.md'\nopen(target, 'w').write('x')"), ['/proj/build/evidence/run.md'], 'built into the path');
  assert.deepEqual(writes("paths = []\npaths.append('build/evidence/run.md')\nopen(paths[0], 'w').write('x')"), ['/proj/build/evidence/run.md'], 'put in a list the path comes from');
  assert.deepEqual(writes("def save(p):\n    open(p, 'w').write('x')\nsave('build/evidence/run.md')"), ['/proj/build/evidence/run.md'], 'a parameter takes any literal');
  assert.deepEqual(writes("listed = ['build/evidence/run.md']\ndef save(p):\n    open(p, 'w').write('x')"), [], 'a function nothing calls feeds its parameter nothing');
  // a name is read in its own function: another function's `out` is not this one's
  const scoped = "def a():\n    out = ['build/evidence/run.md']\n    return out\ndef b():\n    out = pick()\n    open(out, 'w').write('x')";
  assert.deepEqual(writes(scoped), []);
  assert.deepEqual(writes("def a():\n    return 'build/evidence/run.md'\ndef b():\n    open(a(), 'w').write('x')"), ['/proj/build/evidence/run.md'], 'a function whose result is the path');
  assert.deepEqual(writes("f = lambda: 'build/evidence/run.md'\nopen(f(), 'w').write('x')"), ['/proj/build/evidence/run.md'], 'a lambda stays opaque: every literal');
});

// KWB-565 (vsynthgt KF-1811): a built program's path handed to what runs it was read as written, because another write (a copy into
// a temp folder) had a path the reader could not work out.
test('a path only run or handed to an imported function is no write; a written one still is', () => {
  const writes = (code: string, lang: 'python' | 'node' = 'python'): string[] => programWrites({ lang, code }, at, none).map((w) => w.path);
  const head = 'import shutil, subprocess, os\nfrom gate import judge, save\nshutil.copyfile(a, pick())\n';
  assert.deepEqual(writes(`${head}print(judge(Path('out/dev/prog'), c))`), []);
  assert.deepEqual(writes(`${head}subprocess.run(['x', str(Path('out/dev/prog'))])\nos.system('out/dev/other')`), []);
  assert.deepEqual(writes(`${head}exe = Path('out/dev/prog')\nsubprocess.run([str(exe), '-v'])`), []);
  assert.deepEqual(writes("const { execFileSync } = require('child_process')\nfs.writeFileSync(pick(), 'x')\nexecFileSync('out/dev/prog', [])", 'node'), []);
  assert.deepEqual(writes(`${head}save('out/dev/x.h')`), ['/proj/out/dev/x.h'], 'a function named as a writer');
  assert.deepEqual(writes(`${head}open(judge('out/dev/x.h'), 'w')`), ['/proj/out/dev/x.h'], 'what the written path is made from');
  assert.deepEqual(writes(`${head}exe = 'out/dev/x.h'\nsubprocess.run([exe])\nopen(exe2 or exe, 'w')`), ['/proj/out/dev/x.h'], 'run and written');
  assert.deepEqual(writes(`def put_it(p):\n    open(p, 'w')\nput_it('out/dev/x.h')`), ['/proj/out/dev/x.h'], 'the program\'s own function');
  assert.deepEqual(writes(`${head}k = 'out/dev/x.h'\nhelper.path = k`), ['/proj/out/dev/x.h'], 'a plain name stays a guess');
});
