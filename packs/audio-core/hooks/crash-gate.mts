// crash-gate (PreToolUse, Bash): a plug-in project does not land changed code, and does not release, without a crash test of the
// host's lifecycle paths that passed for that code (KWB-570: a duplicated track crashed the host, on a path no test had run).
// A plug-in project is one whose CMakeLists.txt calls juce_add_plugin, or whose layout.json has
//   "crash": { "code": ["src/**"], "report": "build/evidence/**/crash*.json" }   ("crash": false turns the gate off)
// It judges a landing (`git merge <branch>` on a trunk) of a branch that changed that code, and a release (a new `v*` tag, or
// `gh release create`). The report (the crash-test skill's runner writes it, committed) must carry the code's key
// (`--key`), the address and undefined sanitizers, the hardened library, every case passing with its plant seen red, and
// pluginval at strictness 10 or why it is missing (lib/crash-report.mts). `--selftest` proves it.
// A judge on the hook contract: it writes no file.
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gitOut } from './lib/git-run.mts';
import { matchesAny } from './lib/glob.mts';
import { contextOf, isMain, runAsHook, writeVerdict } from './lib/hook-log.mts';
import { parseJson } from './lib/json.mts';
import { landingsOf } from './lib/landings.mts';
import { readLayout } from './lib/layout.mts';
import { codeKey } from './lib/look-key.mts';
import { checkoutRoot, claudeRoot, folderAt } from './lib/project.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Env, Hook, HookContext, HookEvent } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { gateOf, judge } from './lib/crash-report.mts';
import type { CrashGate, Found, Report } from './lib/crash-report.mts';

/** A new version tag or a GitHub release; -C folder in group 1. Listing and deleting tags is neither. */
const RELEASE = /(?:^|[;&|\n]\s*)(?:\w+=\S+\s+)*(?:git\s+(?:-C\s+(\S+)\s+)?tag\s+(?!-[dln]|--(?:delete|list|contains|sort))(?:-[asf]\s+|-m\s+(?:"[^"]*"|'[^']*'|\S+)\s+)*["']?v\d|gh\s+release\s+create\b)/g;

const git = (root: string, env: Env, ...args: string[]): string | null => gitOut(args, { cwd: root, env });
const lines = (text: string | null): string[] => (text ?? '').split('\n').filter(Boolean);
const gateAt = (root: string, ctx: Pick<HookContext, 'projectDir' | 'cwd'>): CrashGate => gateOf(readLayout(claudeRoot(ctx.projectDir, join(root, 'x'), ctx.cwd)));
const keyOf = (root: string, env: Env, gate: CrashGate, ref: string): string => codeKey(root, env, { name: 'crash', reference: '', code: gate.code }, ref);
const isPlugin = (root: string, env: Env, gate: CrashGate, ref: string): boolean =>
  !gate.off && (gate.declared || lines(git(root, env, 'grep', '-l', 'juce_add_plugin', ref, '--', '*CMakeLists.txt')).length > 0);

/** The fault of the report committed on `ref`, or null. */
function faultAt(root: string, env: Env, gate: CrashGate, ref: string): string | null {
  const names = lines(git(root, env, 'ls-tree', '-r', '--name-only', ref)).filter((n) => matchesAny(n, gate.report));
  const found = names.map((path): Found => ({ path, report: parseJson<Report>(git(root, env, 'show', `${ref}:${path}`) ?? '') }));
  return judge(found, gate, keyOf(root, env, gate, ref), ref);
}

function landingFaults(event: HookEvent, ctx: HookContext): string[] {
  return landingsOf(event, ctx).flatMap(({ root, ref }) => {
    const gate = gateAt(root, ctx);
    if (!isPlugin(root, ctx.env, gate, ref)) return [];
    if (!lines(git(root, ctx.env, 'diff', '--name-only', `HEAD...${ref}`)).some((p) => matchesAny(p, gate.code))) return [];
    const no = faultAt(root, ctx.env, gate, ref);
    return no ? [`  landing ${ref}: ${no}`] : [];
  });
}

function releaseFaults(event: HookEvent, ctx: HookContext): string[] {
  const command = event.tool_input?.command ?? '';
  const cwd = event.cwd ?? ctx.cwd;
  return [...command.matchAll(RELEASE)].flatMap((m) => {
    const here = folderAt(command, m.index, cwd, ctx.env.HOME);
    const root = checkoutRoot(ctx.projectDir, join(m[1] ? resolve(here, m[1]) : here, 'x'), ctx.cwd);
    const gate = gateAt(root, ctx);
    if (!isPlugin(root, ctx.env, gate, 'HEAD')) return [];
    const no = faultAt(root, ctx.env, gate, 'HEAD');
    return no ? [`  releasing HEAD: ${no}`] : [];
  });
}

export const hook: Hook = (event, ctx) => {
  if (event.tool_name !== 'Bash' || event.hook_event_name === 'PostToolUse') return pass;
  const why = [...landingFaults(event, ctx), ...releaseFaults(event, ctx)];
  if (!why.length) return pass;
  return refuse(`BLOCKED by crash-gate: this plug-in is not proved against the host's lifecycle paths for this code:\n${why.join('\n')}\n` +
    'Run the crash test (the crash-test skill: each case in its own process under the sanitizers, then pluginval), commit its report, then go on.');
};

/** The key of the code, by hand: `node .claude/hooks/crash-gate.mjs --key` (a report's "code" is this). */
export function printKey(): number {
  const ctx = contextOf();
  const root = checkoutRoot(ctx.projectDir, join(ctx.cwd, 'x'), ctx.cwd);
  writeVerdict({ code: 0, stdout: `${keyOf(root, ctx.env, gateAt(root, ctx), 'HEAD')}\n`, stderr: '' });
  return 0;
}

/** A command that is no landing or release passes in a worktree, and a merge from a worktree on a branch that is no trunk judges nothing. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a command that is no landing passes in the worktree', event: { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git status' }, cwd: '{wt}' }, want: 0 },
    { label: 'a merge from a worktree on a branch that is no trunk judges nothing', event: { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git merge work/x' }, cwd: '{wt}' }, want: 0 },
  ],
};

// its selftest module loads only under --selftest, never on a real call
export async function selftest(): Promise<number> {
  return (await import('./lib/crash-gate-selftest.mts')).selftest(fileURLToPath(import.meta.url));
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'crash-gate', hook, selftest, { flags: { '--key': printKey } });
