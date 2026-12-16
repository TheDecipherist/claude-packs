// lsp-ready (SessionStart): says which of the project's languages have no working language server on this machine, and the one command
// that installs what is missing. It refuses nothing, and says nothing once every language is served. A project that wants no such
// notice names hooks/lsp-ready.mjs in layout.json "disable". What is looked for, and where: lib/lsp.mts.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scratchDir } from './lib/files.mts';
import { gitLines } from './lib/git-run.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { asRecord, parseJson, toJson } from './lib/json.mts';
import { lspGaps, lspNotice } from './lib/lsp.mts';
import { claudeRoot } from './lib/project.mts';
import { git, put, runHook, scratchProject, snapshot, verdicts, writtenSince } from './lib/selftest.mts';
import type { Hook } from './lib/types.d.mts';
import { pass, say } from './lib/verdict.mts';

const COMMAND = 'node .claude/tools/kit.mjs';

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'SessionStart') return pass;
  const projectDir = claudeRoot(ctx.projectDir, join(event.cwd ?? ctx.cwd, 'x'), ctx.cwd);
  const files = gitLines(['ls-files', '-co', '--exclude-standard'], { cwd: projectDir, env: ctx.env });
  const notice = lspNotice(lspGaps(files, { projectDir, mainDir: ctx.projectDir, env: ctx.env }), COMMAND);
  if (notice === '') return pass;
  return say({ systemMessage: notice, hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: notice } });
};

const sources = (n: number): Record<string, string> => Object.fromEntries(Array.from({ length: n }, (_, i) => [`src/m${i}.go`, 'package m\n']));

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const was = { config: process.env['CLAUDE_CONFIG_DIR'], path: process.env['PATH'] };
  const config = scratchDir('cp-lsp-config-');
  const bin = scratchDir('cp-lsp-bin-');
  const gitBin = (was.path ?? '').split(':').filter((d) => !/go\/bin|gopath/i.test(d)).join(':');
  process.env['CLAUDE_CONFIG_DIR'] = config;   // never the user's own plugins: a planted record
  const project = (files: Record<string, string>): string => { const d = scratchProject(files); git(d, 'init', '-q'); return d; };
  const said = (dir: string): string => String(asRecord(parseJson(runHook(hookFile, dir, { hook_event_name: 'SessionStart', cwd: dir }).stdout))?.['systemMessage'] ?? '');
  const record = (scope: object): void => put(join(config, 'plugins/installed_plugins.json'), toJson({ plugins: { 'gopls-lsp@claude-plugins-official': [scope] } }));
  try {
    process.env['PATH'] = gitBin;
    const go = project(sources(5));
    const before = snapshot(go);
    const neither = said(go);
    record({ scope: 'project', projectPath: '/somewhere/else' });
    const elsewhere = said(go);
    record({ scope: 'project', projectPath: go });
    const noProgram = said(go);
    put(join(bin, 'gopls'), '');
    process.env['PATH'] = `${bin}:${gitBin}`;
    const notRunnable = said(go);
    return verdicts('lsp-ready', [
      ['no plugin, no program: both named', neither.includes('the plugin gopls-lsp') && neither.includes('the program gopls'), true],
      ['with the command that installs them', neither.includes('kit.mjs lsp install'), true],
      ['a plugin installed for another project does not count', elsewhere.includes('the plugin gopls-lsp'), true],
      ['the plugin here, no program: only the program named', !noProgram.includes('the plugin gopls') && noProgram.includes('the program gopls'), true],
      ['a file of that name that cannot run is no program', notRunnable.includes('the program gopls'), true],
      ['four files are not the project\'s language', said(project(sources(4))), ''],
      ['vendored files are not its own', said(project(Object.fromEntries(Object.entries(sources(6)).map(([f, t]) => [`vendor/${f}`, t])))), ''],
      ['another event says nothing', runHook(hookFile, go, { hook_event_name: 'Stop', cwd: go }).stdout, ''],
      ['it writes no file (the write trap)', writtenSince(go, before).join(','), ''],
    ]);
  } finally {
    for (const [name, value] of [['CLAUDE_CONFIG_DIR', was.config], ['PATH', was.path]] as const) if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'lsp-ready', hook, selftest);
