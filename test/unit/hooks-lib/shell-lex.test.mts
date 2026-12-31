// shell-lex.mts: the one owner of heredoc cutting, quote blanking, command splitting and installedPackages (W2.5).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blankQuotes, commandsIn, cutHeredocs, dropHeredocs, installedPackages, lex, simpleCommands, splitCommand } from '../../../packs/base/hooks/lib/shell-lex.mts';
import { bareWords } from '../../../packs/base/hooks/lib/command-prefix.mts';
import { whatRuns } from '../../../packs/base/hooks/lib/commands.mts';

test('simpleCommands splits where the shell does, never in a quote, and keeps a $( )\'s outer words together (KWB-314, KWB-322)', () => {
  assert.deepEqual(simpleCommands("cd x && grep -n 'a|b' f; echo ok"), [['cd', 'x'], ['grep', '-n', 'a|b', 'f'], ['echo', 'ok']]);
  assert.deepEqual(simpleCommands('echo $(cat f) ctest'), [['cat', 'f'], ['echo', 'ctest']]);
  assert.deepEqual(simpleCommands('cmake --preset dev \\\n  -DA=1 > out.txt 2>&1'), [['cmake', '--preset', 'dev', '-DA=1']]);
});

test("a process substitution runs its own command, and the outer command's words go on after it (KWB-653)", () => {
  assert.deepEqual(simpleCommands('diff <(grep -v x build/e/a.txt) build/e/b.txt'), [['grep', '-v', 'x', 'build/e/a.txt'], ['diff', 'build/e/b.txt']]);
  assert.deepEqual(simpleCommands('while read l; do echo "$l"; done < <(ls w) build/x'), [['while', 'read', 'l'], ['do', 'echo', '$l'], ['ls', 'w'], ['done', 'build/x']]);
  assert.deepEqual(simpleCommands('cat f > >(tee log) build/x'), [['tee', 'log'], ['cat', 'f', 'build/x']]);
});

test('commandsIn follows every cd in order, whatever joins it (KWB-322)', () => {
  assert.deepEqual(commandsIn('cd /w/wt; ls; cd out && make', '/p', '/h').map((r) => r.cwd), ['/w/wt', '/w/wt/out']);
  assert.deepEqual(commandsIn('cd ~/x || exit; pwd', '/p', '/h').map((r) => r.cwd), ['/h/x', '/h/x']);
});

test('whatRuns finds the program past keywords, launchers, a shell given a script and the kit\'s command tools', () => {
  assert.deepEqual(whatRuns(['then', 'nice', '-n', '10', 'ctest', '-R', 'x']), { program: ['ctest', '-R', 'x'], through: [] });
  assert.deepEqual(whatRuns(['caffeinate', '-i', '-w', '83687']).program, []);
  assert.deepEqual(whatRuns(['node', '.claude/tools/buildq.mjs', 'node', '.claude/tools/quiet-test.mjs', 'ctest', '-N']),
    { program: ['ctest', '-N'], through: ['node', 'buildq.mjs', 'node', 'quiet-test.mjs'] });
  assert.deepEqual(whatRuns(['node', '.claude/tools/governed.mjs', '--for', 'install', '--want', '1', '--', 'docling', 'a.pdf']).program, ['docling', 'a.pdf']);
  assert.deepEqual(whatRuns(['bash', 'tools/build.sh', 'build', 'x']).program, ['tools/build.sh', 'build', 'x']);
});
import { gitAdds } from '../../../packs/base/hooks/lib/git-adds.mts';
import { evaluate, scan } from '../../../packs/base/hooks/lib/program-read.mts';
import { maskSecrets } from '../../../packs/base/hooks/lib/secret-patterns.mts';

test('cutHeredocs keeps each body in order and leaves a numbered marker', () => {
  const { text, bodies } = cutHeredocs('cat <<EOF > a\nhello\nEOF\ncat <<-X\n\tbye\n\tX\nls');
  assert.deepEqual(bodies, ['hello\n', 'bye\n']);
  assert.match(text, /<<HEREDOC0/);
  assert.match(text, /<<HEREDOC1/);
  assert.ok(text.endsWith('ls'));
});

test('lex removes quotes from words and reads redirections and control operators', () => {
  assert.deepEqual(lex(`echo 'a b' "c\\"d" > out; ls | wc`), [
    { w: 'echo' }, { w: 'a b' }, { w: 'c"d' }, { op: '>', fd: '', doc: undefined }, { w: 'out' }, { op: ';' }, { w: 'ls' }, { op: '|' }, { w: 'wc' },
  ]);
  assert.deepEqual(lex('2>&1'), [{ op: '>&', fd: '2', doc: undefined }]);
});

test('dropHeredocs, blankQuotes and splitCommand', () => {
  assert.equal(dropHeredocs('cat <<EOF\ngit add .\nEOF\nls'), 'cat \nls');
  assert.equal(blankQuotes(`echo "a && b" 'c'`), "echo '' ''");
  assert.deepEqual(splitCommand('a && b || c; d | e'), ['a ', ' b ', ' c', ' d ', ' e']);
  assert.deepEqual(splitCommand('a\nb', { newline: true }), ['a', 'b']);
  assert.deepEqual(splitCommand('a & b', { background: true }), ['a ', ' b']);
  assert.deepEqual(splitCommand('a >& b', { background: true }), ['a >& b']);
  assert.deepEqual(splitCommand('a $(b)', { subshell: true }), ['a ', 'b', '']);
});

test('installedPackages reads every install call and leaves flags and heredoc text out', () => {
  assert.deepEqual(installedPackages('npm i -D zod@3 left-pad && pnpm add foo; ls'), [
    { part: 'npm i -D zod@3 left-pad', packages: ['zod@3', 'left-pad'] },
    { part: 'pnpm add foo', packages: ['foo'] },
  ]);
  assert.deepEqual(installedPackages('cat <<EOF\nnpm install evil\nEOF'), []);
  assert.deepEqual(installedPackages('npm run build'), []); // planted wrong input: not an install
});

test('bareWords drops assignments and wrappers with their options', () => {
  assert.deepEqual(bareWords(['FOO=1', 'timeout', '-k', '5', '100', 'git', 'push']), ['git', 'push']);
  assert.deepEqual(bareWords(['sudo', '-u', 'me', 'env', 'A=b', 'ls']), ['ls']);
  assert.deepEqual(bareWords([]), []);
});

test('gitAdds finds adds with their folder, skips dry runs and heredoc text', () => {
  assert.deepEqual(gitAdds('git -C sub add a b && git add -n c', '/r'), [{ dir: '/r/sub', args: ['a', 'b'] }]);
  assert.deepEqual(gitAdds('cat <<EOF\ngit add x\nEOF', '/r'), []);
});

test('program-read scans literals and evaluates a joined path with the caller\'s home', () => {
  const { code, lits } = scan(`p = Path.home() / "a" / 'b'`, 'python');
  assert.deepEqual(lits, ['a', 'b']);
  const ctx = { env: new Map(), lits, lang: 'python', at: (p: string) => p, readText: () => null, home: '/h' };
  assert.deepEqual(evaluate(code.split('=')[1] ?? '', ctx), { t: 'path', v: '/h/a/b' });
  assert.equal(evaluate('Path.home()', { ...ctx, home: undefined }), null);
});

test('maskSecrets masks a token and a password word', () => {
  assert.equal(maskSecrets('x ghp_' + 'a'.repeat(36)), 'x [a GitHub token]');
  assert.equal(maskSecrets('password=hunter22'), 'password=[masked]');
});

// KWB-392: a double-quoted string holds a $( ) whose own quotes close nothing of the outer one
const NESTED = `for n in a b; do echo "$n now $(node h.mjs --key $n) report $(python3 -c "import json;print(json.load(open('build/evidence/app/$n.json'))['code'])")"; done`;

test('a double-quoted string keeps its $( ) whole, inner quotes and all (KWB-392)', () => {
  assert.deepEqual(simpleCommands(NESTED).map((w) => w[0]), ['for', 'node', 'python3', 'do', 'done']);   // the two $( ) run; the path in python's -c text is no word
  assert.equal(lex('echo "a $(b "c" d) e" f').filter((t) => 'w' in t).length, 3);
  assert.deepEqual(simpleCommands('echo "x `cat \'a b\'` y" z').map((w) => w[0]), ['cat', 'echo']);
  assert.deepEqual(simpleCommands('echo "r: $(build/dev/x)"'), [['build/dev/x'], ['echo', 'r: $(build/dev/x)']]);
  assert.deepEqual(simpleCommands('echo "a)" && ls'), [['echo', 'a)'], ['ls']]);
});
