// app-proof (PreToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): a step that changed the app's code (what makes sound or draws
// the UI) is not ticked, finished or landed without fresh proofs of the app the user opens (KWB-377). A synth was called 16 of 20
// steps done on harness evidence while its standalone played no note, beeped at its keys, crashed on Bluetooth MIDI, moved 15 of
// 111 controls audibly and never followed a patch change; done-means-fresh-evidence said so, and nothing enforced it.
// It judges three routes to "done":
//   - a write to build.md that ticks a step line (`- [x] ...`) not ticked before;
//   - the project's step tool finishing a step (`<commands.step> finish`, or any `step.py finish`);
//   - a landing (`git merge <branch>` on a trunk), as look-gate and cpu-gate read one.
// Each proof (lib/app-proof-report.mts: launched, controls, follows, voices, layers) whose code the branch changed since the trunk needs
// its report, passing, for the code as it stands: its "code" equal to `node .claude/hooks/app-proof.mjs --key <name>`. A tick and
// a finish read the working tree; a landing reads the branch. A layout turns a proof off with `"appProof": { "<name>": false }`.
// A report is a claim until the lead has run the gate: its key moves with every change to the code it proves, so an agent's old
// report never stands for code changed after it. `--selftest` proves it; `--key <name>` prints a proof's key.
// A judge on the hook contract: it writes no file.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codeKey, landingsOf, workingKey } from './look-gate.mts';
import { proofFault, proofsOf } from './lib/app-proof-report.mts';
import type { Proof } from './lib/app-proof-report.mts';
import { gitOut } from './lib/git-run.mts';
import { matchesAny } from './lib/glob.mts';
import { contextOf, isMain, runAsHook, writeVerdict } from './lib/hook-log.mts';
import { parseJson } from './lib/json.mts';
import { readLayout, uiGlobs } from './lib/layout.mts';
import { checkoutRoot, claudeRoot } from './lib/project.mts';
import { trunkRef } from './lib/trunk.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Env, Hook, HookContext, HookEvent, Layout, Verdict } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { judgeVerdict } from './lib/writes.mts';

const TICKED = /^\s*[-*]\s+\[[xX]\]/;
const FINISH = /\bstep(?:\.\w+)?\s+finish\b/;
const git = (root: string, env: Env, ...args: string[]): string | null => gitOut(args, { cwd: root, env });
const lines = (text: string | null): string[] => (text ?? '').split('\n').filter(Boolean);
const layoutAt = (root: string, ctx: Pick<HookContext, 'projectDir' | 'cwd'>): Layout => readLayout(claudeRoot(ctx.projectDir, join(root, 'x'), ctx.cwd));
/** The proofs the layout at this checkout owes, the editor's own folders included (KWB-391). */
const proofsAt = (root: string, ctx: Pick<HookContext, 'projectDir' | 'cwd'>): Proof[] => { const layout = layoutAt(root, ctx); return proofsOf(layout, uiGlobs(layout)); };
const asLook = (p: Proof) => ({ name: p.name, reference: '', code: p.code });

/** The step lines a text ticks that the text before did not. */
export const newTicks = (before: string, after: string): string[] => {
  const was = new Set(before.split('\n').filter((l) => TICKED.test(l)).map((l) => l.trim()));
  return after.split('\n').filter((l) => TICKED.test(l) && !was.has(l.trim()));
};

/** Each proof the working tree owes and lacks, against the trunk: the tree a tick or a finish stands on. */
function workingFaults(root: string, ctx: HookContext): string[] {
  const proofs = proofsAt(root, ctx);
  const trunk = proofs.length ? trunkRef(root, ctx.env) : undefined;
  const base = trunk ? git(root, ctx.env, 'merge-base', trunk, 'HEAD')?.trim() : undefined;
  if (!trunk || !base) return [];
  const changed = [...lines(git(root, ctx.env, 'diff', '--name-only', base)), ...lines(git(root, ctx.env, 'ls-files', '--others', '--exclude-standard'))];
  return proofs.filter((p) => changed.some((f) => matchesAny(f, p.code))).flatMap((p) => {
    const file = join(root, p.report);
    const text = existsSync(file) ? readFileSync(file, 'utf8') : null;
    const no = text === null ? `no report at ${p.report}` : proofFault(p, parseJson(text), workingKey(root, ctx.env, asLook(p)), parseJson(git(root, ctx.env, 'show', `${trunk}:${p.report}`) ?? 'null'));
    return no ? [`  ${p.name}: ${no}`] : [];
  });
}

/** Each proof a landing owes and its branch lacks. */
function landingFaults(event: HookEvent, ctx: HookContext): string[] {
  return landingsOf(event, ctx).flatMap(({ root, ref }) => {
    const changed = lines(git(root, ctx.env, 'diff', '--name-only', `HEAD...${ref}`));
    return proofsAt(root, ctx).filter((p) => changed.some((f) => matchesAny(f, p.code))).flatMap((p) => {
      const text = git(root, ctx.env, 'show', `${ref}:${p.report}`);
      const no = text === null ? `no report at ${p.report} on ${ref}` : proofFault(p, parseJson(text), codeKey(root, ctx.env, asLook(p), ref), parseJson(git(root, ctx.env, 'show', `HEAD:${p.report}`) ?? 'null'));
      return no ? [`  ${p.name} (${ref}): ${no}`] : [];
    });
  });
}

const blocked = (what: string, why: readonly string[]): string =>
  `BLOCKED by app-proof: ${what} changed the app's code (what makes sound or draws the UI), and the app the user opens is not proved for that code:\n${why.join('\n')}\n` +
  'Run each gate named (the the-launched-app-proves-the-step rule: the launched app, every control kind reaching the audio, the UI following every load, ' +
  'voice modes by the firmware, a full-window layer taking the window at 16:9), commit its passing report for the code as it stands (`node .claude/hooks/app-proof.mjs --key <name>`), then tick. ' +
  'A report an agent wrote is a claim: run the gate yourself.\n';

function command(event: HookEvent, ctx: HookContext): Verdict {
  const landing = landingFaults(event, ctx);
  if (landing.length) return refuse(blocked('this branch', landing));
  const cmd = event.tool_input?.command ?? '';
  const root = checkoutRoot(ctx.projectDir, join(event.cwd ?? ctx.cwd, 'x'), ctx.cwd);
  const step = layoutAt(root, ctx).commands?.['step'];
  const finishing = FINISH.test(cmd) || (!!step && cmd.includes(`${step} finish`));
  const why = finishing ? workingFaults(root, ctx) : [];
  return why.length ? refuse(blocked('this step', why)) : pass;
}

export const hook: Hook = (event, ctx) => {
  if (event.tool_name === 'Bash' && event.hook_event_name !== 'PostToolUse') {
    const said = command(event, ctx);
    if (said.code) return said;
  }
  return judgeVerdict(event, {
    name: 'app-proof',
    write: (w, rel) => {
      if (rel !== 'build.md' || w.after === null || !newTicks(w.before ?? '', w.after).length) return null;
      const why = workingFaults(checkoutRoot(ctx.projectDir, w.path, ctx.cwd), ctx);
      return why.length ? blocked('the step this ticks', why) : null;
    },
  }, ctx);
};

/** The key of a proof's code in the working tree, by hand: `node .claude/hooks/app-proof.mjs --key <name>` (a report's "code"). */
export function printKey(args: readonly string[]): number {
  const ctx = contextOf();
  const name = args[args.indexOf('--key') + 1];
  const root = checkoutRoot(ctx.projectDir, join(ctx.cwd, 'x'), ctx.cwd);
  const proof = proofsAt(root, ctx).find((p) => p.name === name);
  if (!proof) { writeVerdict({ code: 1, stdout: '', stderr: `app-proof: no proof named "${String(name)}" (launched, controls, follows, voices, layers; layout.json appProof)\n` }); return 1; }
  writeVerdict({ code: 0, stdout: `${workingKey(root, ctx.env, asLook(proof))}\n`, stderr: '' });
  return 0;
}

/** With no trunk in either checkout nothing is owed; a command that is no landing or finish passes, and so does an unticked edit. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a command that is no landing passes in the worktree', event: { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git status' }, cwd: '{wt}' }, want: 0 },
    { label: 'a step left unticked in the worktree\'s build.md passes', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/build.md', content: '## Steps\n- [ ] W1 the voices\n' } }, want: 0 },
  ],
};

// its selftest module loads only under --selftest, never on a real call
export async function selftest(): Promise<number> {
  return (await import('./lib/app-proof-selftest.mts')).selftest(fileURLToPath(import.meta.url));
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'app-proof', hook, selftest, { flags: { '--key': printKey } });
