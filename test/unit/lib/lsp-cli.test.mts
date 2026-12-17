// lib/lsp-cli.mts: `lsp` says what a project's languages lack, `lsp install` installs both halves, `init` the plugins alone. The
// machine is planted (its plugin record and its PATH) and every command is a planted function, so nothing is installed.
import assert from 'node:assert/strict';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { RunCommand } from '../../../lib/lsp-cli.mts';
import { lspAtInit, lspCommand, sayLsp } from '../../../lib/lsp-cli.mts';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { commitFiles, git } from '../../../packs/base/hooks/lib/selftest.mts';
import { SERVERS } from '../../../packs/base/hooks/lib/lsp.mts';

interface Machine { dir: string; env: Record<string, string>; ran: string[]; said: string[]; run: RunCommand; log: (line: string) => void; program: (name: string) => void; plugin: (name: string) => void }

/** A project with five files of `ext` on a machine with no plugin and no program; its commands install what they name. */
function machine(ext: string): Machine {
  const dir = scratchDir('lsp-project-');
  for (const n of [1, 2, 3, 4, 5]) put(join(dir, `src/m${n}${ext}`), '\n');
  const [config, bin] = [scratchDir('lsp-config-'), scratchDir('lsp-bin-')];
  const env = { CLAUDE_CONFIG_DIR: config, PATH: bin, HOME: config, GOBIN: '', GOPATH: '' };   // never the machine's own ~/go/bin (KWB-440)
  const ran: string[] = [];
  const said: string[] = [];
  const plugin = (name: string): void => put(join(config, 'plugins/installed_plugins.json'), JSON.stringify({ plugins: { [name]: [{ scope: 'project', projectPath: dir }] } }));
  const program = (name: string): void => { put(join(bin, name), ''); chmodSync(join(bin, name), 0o755); };
  const run: RunCommand = (words) => {
    const line = typeof words === 'string' ? words : words.join(' ');
    ran.push(line);
    const named = /plugin install (\S+)/.exec(line)?.[1];
    if (named !== undefined) plugin(named);
    if (line.startsWith('go install')) program('gopls');
    return true;
  };
  return { dir, env, ran, said, run, log: (l) => { said.push(l); }, program, plugin };
}

test('lsp names the plugin, the program and the command that installs them, and exits 0', () => {
  const m = machine('.go');
  assert.equal(lspCommand(m.dir, undefined, m), 0);
  assert.match(m.said.join('\n'), /Go \(5 files\): missing the plugin gopls-lsp@\S+ and the program gopls \(go install [^)]+\)/);
  assert.deepEqual(m.ran, [], 'saying it runs nothing');
});

test('lsp install installs the plugin for this project and then its program, and the language is served', () => {
  const m = machine('.go');
  assert.equal(lspCommand(m.dir, 'install', m), 0);
  assert.deepEqual(m.ran, ['claude plugin marketplace add anthropics/claude-plugins-official', 'claude plugin install gopls-lsp@claude-plugins-official --scope project', 'go install golang.org/x/tools/gopls@latest']);
  assert.match(m.said.at(-1) ?? '', /every language this project uses has one/);
});

test('lsp install exits 1 and names the program when its command failed', () => {
  const m = machine('.go');
  assert.equal(lspCommand(m.dir, 'install', { ...m, run: () => false }), 1);
  assert.match(m.said.join('\n'), /gopls is still missing/);
});

test('init installs the plugin and never a program, and nothing with CLAUDE_PACKS_LSP=off', () => {
  const m = machine('.go');
  lspAtInit(m.dir, { ...m, env: { ...m.env, CLAUDE_PACKS_LSP: 'off' } });
  assert.equal(m.ran.length, 0);
  lspAtInit(m.dir, m);
  assert.equal(m.ran.filter((c) => c.includes('plugin install')).length, 1);
  assert.equal(m.ran.filter((c) => c.startsWith('go install')).length, 0);
});

test('a served language is not mentioned', () => {
  const m = machine('.py');
  m.plugin('pyright-lsp@claude-plugins-official');
  m.program('pyright-langserver');
  sayLsp(m.dir, m);
  assert.deepEqual(m.said, []);
});

test('a plugin installed for the main checkout serves its worktree', () => {
  const m = machine('.go');
  git(m.dir, 'init', '-q');
  commitFiles(m.dir, 'one', { 'go.mod': 'module m\n' });
  const worktree = join(m.dir, '.claude/worktrees/w');
  git(m.dir, 'worktree', 'add', '-q', worktree);
  m.plugin('gopls-lsp@claude-plugins-official');
  sayLsp(worktree, { ...m, env: { ...m.env, PATH: `${m.env['PATH'] ?? ''}:${process.env['PATH'] ?? ''}` } });
  assert.doesNotMatch(m.said.join('\n'), /the plugin gopls/);
});

test('a TypeScript project gets the kit\'s plugin with TypeScript 7 and the official one before it', () => {
  const m = machine('.ts');
  sayLsp(m.dir, m);
  assert.match(m.said.join('\n'), /typescript-lsp@claude-plugins-official/);
  put(join(m.dir, 'node_modules/typescript/package.json'), '{"version":"7.0.2"}');
  sayLsp(m.dir, m);
  assert.match(m.said.at(-1) ?? '', /the plugin kit-typescript-lsp@claude-packs-kit/);
  m.plugin('typescript-lsp@claude-plugins-official');
  m.program('typescript-language-server');
  const before = m.said.length;
  sayLsp(m.dir, m);
  assert.equal(m.said.length, before, 'the official server serves it as well');
});

test('every row names a plugin of a known marketplace, and has a program', () => {
  for (const s of SERVERS) assert.ok(/^[\w-]+@(?:claude-plugins-official|claude-packs-kit)$/.test(s.plugin) && s.binary !== '', s.plugin);
});

/** A Go project whose plugin is installed and whose gopls sits in `folder`, which is not on PATH (KWB-440). */
function offPath(folder: (home: string) => string, env: (home: string) => Record<string, string> = () => ({})): Machine & { where: string } {
  const m = machine('.go');
  const home = scratchDir('lsp-home-');
  const where = folder(home);
  put(join(where, 'gopls'), '');
  chmodSync(join(where, 'gopls'), 0o755);
  m.plugin(`gopls-lsp@claude-plugins-official`);
  Object.assign(m.env, { HOME: home }, env(home));
  return { ...m, where };
}

test('a program its installer left outside PATH is named with its folder and the line that adds it (KWB-440)', () => {
  const m = offPath((home) => join(home, 'go/bin'));
  assert.equal(lspCommand(m.dir, undefined, m), 0);
  const said = m.said.join('\n');
  assert.ok(said.includes(`gopls is installed in ${m.where}, which is not on PATH`), said);
  assert.ok(said.includes(`export PATH="${m.where}:$PATH"`), said);
  assert.doesNotMatch(said, /lsp install/, 'installing again would change nothing, so it is not offered');
});

test('lsp install does not install again a program that is only off PATH, and still exits 1 (KWB-440)', () => {
  const m = offPath((home) => join(home, 'go/bin'));
  assert.equal(lspCommand(m.dir, 'install', m), 1);
  assert.deepEqual(m.ran.filter((l) => l.startsWith('go install')), []);
});

test('GOBIN and GOPATH say where go install put it (KWB-440)', () => {
  for (const [folder, env] of [
    [(home: string) => join(home, 'tools'), (home: string) => ({ GOBIN: join(home, 'tools') })],
    [(home: string) => join(home, 'work/bin'), (home: string) => ({ GOPATH: join(home, 'work') })],
  ] as const) {
    const m = offPath(folder, env);
    lspCommand(m.dir, undefined, m);
    assert.ok(m.said.join('\n').includes(`gopls is installed in ${m.where}`), m.said.join('\n'));
  }
});
