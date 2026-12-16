// look-gate (PreToolUse on every write and Bash, PostToolUse on Bash): a page drawn from a reference picture lands only with a passing look report for
// the code that draws it (1.3.2: three pages of a plugin's editor landed far plainer than their mock-ups, judged by eye, and
// nothing stopped them). A project declares its looks in layout.json:
//   "looks": [{ "name": "home", "reference": "design/reference/home.webp", "code": ["src/app/home/**"],
//               "report": "build/evidence/looks/home.json" }]      (report defaults to build/evidence/looks/<name>.json)
// The report is what the project's look gate writes (the analyse-reference-look skill's gate), committed on the branch:
//   { "reference": "...", "code": "<node .claude/hooks/look-gate.mjs --key <name>>", "verdict": "pass" | "fail", "measures": { ... },
//     "census": { ... }, "census_plants": { ... },   (the detail census, lib/look-census.mts: KWB-376)
//     "states": { "fresh-open": {...}, "factory-presets": {...} }, "states_plants": { ... },   (lib/look-states.mts: KWB-423)
//     "frame": { "idle": {...}, "edit": {...}, "load": {...} }, "frame_plants": { ... } }   (the page's work, lib/look-frame.mts: KWB-433)
// "code" is a hash of the files that draw the look (what the report is "for"), so a report changes only when that code or the
// verdict does: two branches that each ran the gate on a page they left alone write the same bytes and merge with no conflict
// (KWB-121; a "commit" field changed on every run and conflicted at every merge). A report with "commit" and no "code" still
// counts the old way: its commit must be at or after the last commit that changed the code.
// After a build command, a branch whose look code changed since the trunk is told which looks are due (no refusal: a render
// takes longer than a hook may). At a landing (`git merge <branch>` on a trunk), each look whose code the branch changed needs
// its report on that branch with verdict "pass" and a "code" equal to the key of the code on that branch;
// missing, failing or stale refuses the landing. The landing also needs every picture the look is drawn from (`references`, one passing
// page row each) and the user's own stop on that code (lib/look-stop.mts, KWB-394 to 397); no tool call may write a stop. `--selftest` proves it; `--key <name>` prints a look's key by hand.
// A landing that changes native drawing code no look covers is told so, and goes through (lib/look-undeclared.mts).
// A judge on the hook contract (typescript order W4): it writes no file. The key's hash is lib/look-key.mts's sha256, kept: every key a report
// already holds was made with it (hash.mts owns the kit's sha1 ids, which these are not).
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchesAny } from './lib/glob.mts';
import { trunkRef } from './lib/trunk.mts';
import { gitOut } from './lib/git-run.mts';
import { contextOf, isMain, runAsHook, writeVerdict } from './lib/hook-log.mts';
import { landingsOf } from './lib/landings.mts';
import { censusFault } from './lib/look-census.mts';
import { frameFault } from './lib/look-frame.mts';
import { statesFault } from './lib/look-states.mts';
import { undeclaredDrawing, undeclaredNotice } from './lib/look-undeclared.mts';
import { codeKey, workingKey } from './lib/look-key.mts';
import { printKey as printWorkingKey } from './lib/print-key.mts';
import { pagesFault, referencesOf, signFault, stopFault, stopPath } from './lib/look-stop.mts';
import { blankQuotes } from './lib/shell-lex.mts';
import { writesOf } from './lib/writes.mts';
import { parseJson } from './lib/json.mts';
import { readLayout } from './lib/layout.mts';
import { checkoutRoot, claudeRoot, commandLeavesProject } from './lib/project.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, HookContext, HookEvent, Look } from './lib/types.d.mts';
import { pass, refuse, say } from './lib/verdict.mts';

// The build commands themselves: the queue (buildq) runs test runs too, and a test run changes no look (KWB-247)
const BUILD = /\b(?:cmake\s+--build|ninja|make|npm\s+run\s+build|cargo\s+build|vite\s+build)\b/;

/** A look with its report path settled. */
export type DeclaredLook = Look & { report: string };
/** What a look report holds that the gate reads. */
interface Report { verdict?: unknown; code?: unknown; commit?: unknown; held_out?: unknown; census?: unknown; census_plants?: unknown; states?: unknown; states_plants?: unknown; frame?: unknown; frame_plants?: unknown; pages?: unknown; waivers?: unknown }

/** How many rows a passing report may hold out, unless the look's own `heldOutMax` says otherwise (KWB-217: a run held out 14). */
export const HELD_OUT_MAX = 2;
const num = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);

/** Why a report's held-out rows do not let it pass, or null. A row is held out only when no token can draw it: it names the
 *  reference's reading, the render's reading with the token at the end of its range (`limit`) and why; a fit's best is no limit.
 *  More rows than the look allows is a missing token (a moat, a lit rim), not a reading out of reach. */
export function heldOutFault(held: unknown, max: number): string | null {
  if (held === undefined) return null;
  if (held === null || typeof held !== 'object' || Array.isArray(held)) return 'its held_out is not an object of named rows';
  const rows = Object.entries(held as Record<string, unknown>);
  const bare = rows.filter(([, r]) => { const o = (r ?? {}) as Record<string, unknown>; return !num(o.reference) || !num(o.limit) || typeof o.reason !== 'string' || !o.reason; });
  if (bare.length) return `held_out row${bare.length > 1 ? 's' : ''} ${bare.map(([k]) => `"${k}"`).join(', ')} without reference, limit (the render with the token at the end of its range) and reason`;
  if (rows.length > max) return `${rows.length} rows held out, more than ${max}: that many is a token the theme lacks (a moat, a lit rim), not a reading no token can make; add the token, fit it and gate again`;
  return null;
}

/** What a git question needs of the caller: the folder to ask in is each call's own, the environment the event's. */
import type { Env } from './lib/types.d.mts';

const git = (root: string, env: Env, ...args: string[]): string | null => gitOut(args, { cwd: root, env });
const pathspecs = (globs: readonly string[]): string[] => globs.map((g) => `:(glob)${g}`);
const looksOf = (root: string, ctx: Pick<HookContext, 'projectDir' | 'cwd'>): DeclaredLook[] =>
  (readLayout(claudeRoot(ctx.projectDir, join(root, 'x'), ctx.cwd)).looks ?? []).map((l) => ({ ...l, report: l.report ?? `build/evidence/looks/${l.name}.json` }));

// The looks whose code changed between two commits: one diff of every changed path, matched against each look's globs
// (KWB-247: a diff a look cost a git call each, ten looks ten calls after every build)
const changedIn = (root: string, env: Env, from: string, to: string): string[] =>
  (git(root, env, 'diff', '--name-only', `${from}...${to}`) ?? '').split('\n').filter(Boolean);
const touched = (root: string, env: Env, looks: readonly DeclaredLook[], from: string, to: string): DeclaredLook[] => {
  const changed = changedIn(root, env, from, to);
  return looks.filter((l) => changed.some((path) => matchesAny(path, l.code ?? [])));
};


// Why a look may not land on `ref`, or null: its report must be on the branch, pass, and judge the code's last change.
// `tree` is the ref's `ls-tree -r`, read once for every look (KWB-250: three git children a look after every build).
function verdictOf(root: string, env: Env, look: DeclaredLook, ref: string, tree?: string): string | null {
  const text = git(root, env, 'show', `${ref}:${look.report}`);
  if (text === null) return `no look report at ${look.report} on ${ref}`;
  const report = parseJson<Report>(text);
  if (report === null || typeof report !== 'object') return `${look.report} is not JSON`;
  if (report.verdict !== 'pass') return `${look.report} says "${String(report.verdict)}"`;
  const held = heldOutFault(report.held_out, look.heldOutMax ?? HELD_OUT_MAX);
  if (held) return `${look.report} passes only by holding rows out: ${held}`;
  const census = censusFault(report.census, report.census_plants);   // KWB-376: every element the picture shows, present
  if (census) return `${look.report} passes, but ${census}`;
  const states = statesFault(report.states, report.states_plants);   // KWB-423: the app's own states, not a staged one alone
  if (states) return `${look.report} passes, but ${states}`;
  const frame = frameFault(report.frame, report.frame_plants);   // KWB-433: only what reads a change updates, and a load lays out once
  if (frame) return `${look.report} passes, but ${frame}`;
  if (report.code !== undefined) {
    const key = codeKey(root, env, look, ref, tree);
    return report.code === key ? null : `${look.report} judged code ${String(report.code).slice(0, 8)}, but the look's code on ${ref} is ${key.slice(0, 8)}`;
  }
  // only a report in the old form (a commit, no code key) asks git when the look's code last changed
  const last = git(root, env, 'log', '-1', '--format=%H', ref, '--', ...pathspecs(look.code ?? []));
  if (!report.commit || git(root, env, 'merge-base', '--is-ancestor', last ?? '', String(report.commit)) === null) {
    return `${look.report} judged ${String(report.commit ?? 'no commit').slice(0, 8)}, before the look's code last changed in ${String(last).slice(0, 8)}`;
  }
  return null;
}

// Why a proved look still may not land, or null: every picture it is drawn from on this machine and covered by a passing page
// row (KWB-396), and the user's own stop on the code as the branch has it, over every departure the report admits (KWB-394, 397)
function signedOff(root: string, env: Env, look: DeclaredLook, ref: string): string | null {
  const references = referencesOf(look);
  const absent = references.filter((r) => !existsSync(join(root, r)));
  if (absent.length) return `its reference picture${absent.length > 1 ? 's are' : ' is'} not on this machine at ${absent.map((r) => `"${r}"`).join(', ')}: declare each page's picture by its path ("references")`;
  const report = parseJson<Report>(git(root, env, 'show', `${ref}:${look.report}`) ?? '');
  const pages = pagesFault(report, references);
  if (pages) return `${look.report}: ${pages}`;
  return stopFault(git(root, env, 'show', `${ref}:${stopPath(look.report)}`), codeKey(root, env, look, ref), report);
}

function landing(event: HookEvent, ctx: HookContext): ReturnType<Hook> {
  const why: string[] = [];
  const undeclared: string[] = [];
  for (const { root, ref } of landingsOf(event, ctx)) {
    const layout = readLayout(claudeRoot(ctx.projectDir, join(root, 'x'), ctx.cwd));
    undeclared.push(...undeclaredDrawing(layout, changedIn(root, ctx.env, 'HEAD', ref)));
    for (const look of touched(root, ctx.env, looksOf(root, ctx), 'HEAD', ref)) {
      const no = verdictOf(root, ctx.env, look, ref) ?? signedOff(root, ctx.env, look, ref);
      if (no) why.push(`  ${look.name} (${look.reference}): ${no}`);
    }
  }
  const notice = undeclaredNotice(undeclared);
  if (!why.length && !notice) return pass;
  if (!why.length) return say({ systemMessage: notice, hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: notice } });
  return refuse(`BLOCKED by look-gate: this branch changed the code that draws a reference look, and the look is not proved:\n${why.join('\n')}\n` +
    'Run the look gate (the analyse-reference-look skill: render, measure against the reference, plant a fault) and commit its passing report on the branch; ' +
    'then show the user each page beside its picture and wait for their stop (`! node .claude/tools/look-stop.mjs <look>`), commit it, then land. ' +
    'A run with nobody there leaves the branch pushed and says it waits for the stop.');
}

function afterBuild(event: HookEvent, ctx: HookContext): ReturnType<Hook> {
  const command = event.tool_input?.command ?? '';
  if (!BUILD.test(command)) return pass;
  // a build in another folder (`cd ../other-repo && npm run build`) built nothing of this branch: its looks are not due (KWB-386)
  if (commandLeavesProject(ctx.projectDir, command, event.cwd ?? ctx.cwd, ctx.env.HOME)) return pass;
  const root = checkoutRoot(ctx.projectDir, join(event.cwd ?? ctx.cwd, 'x'), ctx.cwd);
  const trunk = trunkRef(root, ctx.env); // the project's trunk (layout.json "trunk"), not a fixed origin/main (KWB-389)
  if (!trunk) return pass;
  const changed = touched(root, ctx.env, looksOf(root, ctx), trunk, 'HEAD');
  const tree = changed.length ? git(root, ctx.env, 'ls-tree', '-r', 'HEAD') ?? undefined : undefined;
  const due = changed.filter((l) => verdictOf(root, ctx.env, l, 'HEAD', tree) !== null);
  if (!due.length) return pass;
  const names = due.map((l) => `${l.name} (${l.reference})`).join(', ');
  return say({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext:
    `look-gate: this branch changed the code that draws ${names}. Compare the render with each reference now, with the analyse-reference-look skill's gate, and commit its passing report: look-gate refuses the landing without it.` } });
}

// A stop is the user's alone (KWB-394): no tool call writes one or runs the tool that signs one
function signing(event: HookEvent, ctx: HookContext): ReturnType<Hook> {
  const paths = writesOf(event, event.cwd ?? ctx.cwd, ctx.env).map((w) => w.path);
  const command = event.tool_name === 'Bash' ? blankQuotes(event.tool_input?.command ?? '') : '';
  const no = signFault(paths, command);
  return no ? refuse(`BLOCKED by look-gate: this call ${no}.`) : pass;
}

// the look's key functions live in lib/look-key.mts (KWB-394: look-stop reads them, and an install may hold this hook back); cpu-gate
// and app-proof import them from here
export { codeKey, workingKey };

export const hook: Hook = (event, ctx) => {
  if (event.hook_event_name !== 'PostToolUse') {
    const signed = signing(event, ctx);
    if (signed !== pass) return signed;
  }
  if (event.tool_name !== 'Bash') return pass;
  return event.hook_event_name === 'PostToolUse' ? afterBuild(event, ctx) : landing(event, ctx);
};

/** The key of a look's code, by hand: `node .claude/hooks/look-gate.mjs --key <name>` (a report's "code" is this). */

export const printKey = (args: readonly string[]): number => printWorkingKey(args, (root, ctx, name) => looksOf(root, ctx).find((l) => l.name === name),
  (name) => `look-gate: no look named "${name}" in layout.json`);

/** After a build, the worktree is told which of its looks are due; main, which declares none, says nothing (the layout of the
 *  worktree's branch and its commit need git: worktree-cases-commands.mjs keeps that step). A command that is no landing passes. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a command that is no landing passes in the worktree', event: { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git status' }, cwd: '{wt}' }, want: 0 },
    { label: 'a merge from a worktree on a branch that is no trunk judges nothing', event: { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git merge work/x' }, cwd: '{wt}' }, want: 0 },
  ],
};

// its selftest module loads only under --selftest, never on a real call (W3.2)
export async function selftest(): Promise<number> {
  return (await import('./lib/look-gate-selftest.mts')).selftest(fileURLToPath(import.meta.url));
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'look-gate', hook, selftest, { flags: { '--key': printKey } });
