// ledger-ids (PreToolUse, Bash; 2.0.0): a ledger keeps one row an ID. Git merges a bug log hunk by hunk, so a merge brings
// back a row the trunk moved or removed (bandwarp WB-1110: a stale open copy of a bug fixed on the trunk, and a branch's
// old numbers beside the new numbers they were renamed to), and two branches that each took the next number leave one ID
// on two rows. Each was found by reading, never by a check. Refused: a `git commit` whose staged ledger heads an ID with
// two rows where HEAD's does not, and a `git merge <ref>` whose merged tree (git merge-tree, git's own merge, built aside
// before anything is touched) does the same. A double HEAD already holds is old debt and passes
// (debt-gates-fail-on-rise); a merge that conflicts in a ledger is judged at its commit, once resolved. The ledgers are
// layout.json `guards.ledgerIds.files` (default bugs.md and workflow-bugs.md), a row a line `- **<ID> `, its ID capitals,
// a dash and digits.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { baseName, gitParts } from './lib/git-parts.mts';
import { gitOut, gitRun } from './lib/git-run.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { readLayout } from './lib/layout.mts';
import { checkoutRoot, claudeRoot } from './lib/project.mts';
import { bashOf, git, put, runHook, scratchProject, snapshot, verdicts, writtenSince } from './lib/selftest.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Env, Hook, HookContext, Layout } from './lib/types.d.mts';
import { judgeVerdict } from './lib/writes.mts';

const ROW = /^- \*\*([A-Z]+-\d+)\b/gm;
const DEFAULT_FILES: readonly string[] = ['bugs.md', 'workflow-bugs.md'];

/** layout.json `guards.ledgerIds.files`: the ledgers a project keeps, relative to its checkout. */
export function ledgerFiles(layout: Layout): readonly string[] {
  const raw: unknown = layout.guards?.['ledgerIds'];
  const files = raw !== null && typeof raw === 'object' && 'files' in raw ? raw.files : undefined;
  return Array.isArray(files) ? files.filter((f): f is string => typeof f === 'string') : DEFAULT_FILES;
}

/** Each ID that heads more than one row of a ledger's text, with its count. */
export function doubledIds(text: string | null): Map<string, number> {
  const counts = new Map<string, number>();
  for (const m of (text ?? '').matchAll(ROW)) counts.set(m[1] ?? '', (counts.get(m[1] ?? '') ?? 0) + 1);
  return new Map([...counts].filter(([, n]) => n > 1));
}

/** The IDs doubled in `after` that are not doubled in `before`, as a line each. */
export function newDoubles(file: string, before: string | null, after: string | null): string[] {
  const old = doubledIds(before);
  return [...doubledIds(after)].filter(([id]) => !old.has(id)).map(([id, n]) => `${file}: ${id} heads ${n} rows`);
}

/** What a commit run in `here` would write: each ledger's staged text against HEAD's. */
function commitFaults(here: string, files: readonly string[], env: Env): string[] {
  const show = (spec: string): string | null => gitOut(['show', spec], { cwd: here, env });
  return files.flatMap((f) => newDoubles(f, show(`HEAD:${f}`), show(`:${f}`)));
}

/** What `git merge <ref>` would write in each ledger, against HEAD's: the tree git merge-tree builds (git's own merge, ort,
 *  the one `git merge` runs: git merge-file was tried and conflicted where ort merged cleanly), its new objects kept in a
 *  folder of their own with the repo's read through it as an alternate, removed after. git freshens an object it finds
 *  (touches its time), and adds none. A merge that conflicts anywhere stops before its commit, which is judged then. */
function mergeFaults(here: string, ref: string, files: readonly string[], env: Env): string[] {
  const objects = gitOut(['rev-parse', '--path-format=absolute', '--git-path', 'objects'], { cwd: here, env });
  if (!objects) return [];
  const aside = mkdtempSync(join(tmpdir(), 'ledger-ids-'));
  try {
    const own = { ...env, GIT_OBJECT_DIRECTORY: aside, GIT_ALTERNATE_OBJECT_DIRECTORIES: objects };
    const built = gitRun(['merge-tree', '--write-tree', 'HEAD', ref], { cwd: here, env: own });
    if (built.status !== 0) return [];
    const tree = built.stdout.split('\n')[0]?.trim() ?? '';
    const show = (spec: string): string | null => gitOut(['show', spec], { cwd: here, env: own });
    return files.flatMap((f) => newDoubles(f, show(`HEAD:${f}`), show(`${tree}:${f}`)));
  } finally {
    rmSync(aside, { recursive: true, force: true });
  }
}

const OPTIONS_WITH_VALUE = new Set(['-m', '-F', '-s', '-X', '--strategy', '--strategy-option', '-c', '-C']);

/** The ref a `git merge` names, or null for --abort, --continue, --quit and a merge with no ref. */
function mergeRef(words: readonly string[]): string | null {
  const rest = words.slice(words.indexOf('merge') + 1);
  if (rest.some((w) => ['--abort', '--continue', '--quit'].includes(w))) return null;
  for (let i = 0; i < rest.length; i += 1) {
    const word = rest[i] ?? '';
    if (OPTIONS_WITH_VALUE.has(word)) i += 1;
    else if (!word.startsWith('-') && word !== "''") return word;
  }
  return null;
}

function ledgerFault(command: string, cwd: string, ctx: HookContext): string | null {
  for (const { here, w } of gitParts(command, cwd)) {
    if (baseName(w[0]) !== 'git') continue;
    const verb = w.find((word, i) => i > 0 && !word.startsWith('-') && w[i - 1] !== '-C');
    if (verb !== 'commit' && verb !== 'merge') continue;
    const root = checkoutRoot(ctx.projectDir, join(here, 'x'), ctx.cwd);
    const files = ledgerFiles(readLayout(claudeRoot(ctx.projectDir, join(here, 'x'), ctx.cwd)));
    const ref = verb === 'merge' ? mergeRef(w) : null;
    const faults = verb === 'commit' || w.includes('--continue') ? commitFaults(root, files, ctx.env)
      : ref ? mergeFaults(root, ref, files, ctx.env) : [];
    if (faults.length) {
      return `BLOCKED by ledger-ids: ${verb === 'merge' ? 'this merge would leave' : 'this commit leaves'} an ID on two rows ` +
        `(${faults.join('; ')}). A merge brings back a row the other side moved or removed, or two branches took one number. ` +
        'Keep the row that is current and take out the stale copy; a second bug on a taken number gets the next free one, ' +
        'and every citation moves with it. Then commit again.\n';
    }
  }
  return null;
}

export const hook: Hook = (event, ctx) => judgeVerdict(event, { name: 'ledger-ids', command: (c, cwd) => ledgerFault(c, cwd, ctx) }, ctx);

/** A commit is judged in the worktree it runs in: its own ledger, not the main checkout's. */
export const worktreeCase: WorktreeCase = {
  steps: [
    { label: 'a commit in the worktree, nothing doubled', event: { tool_name: 'Bash', tool_input: { command: 'git commit -m x' }, cwd: '{wt}' }, want: 0 },
    { label: 'a commit in the main checkout, nothing doubled', event: { tool_name: 'Bash', tool_input: { command: 'git commit -m x' }, cwd: '{here}' }, want: 0 },
  ],
};

const LEDGER = (rows: readonly string[]): string => `# Bugs\n\n## Open\n\n${rows.map((r) => `- **${r} a bug** [gap]\n`).join('')}`;

export function selftest(): number {
  const hookFile = fileURLToPath(import.meta.url);
  const dir = scratchProject({ 'bugs.md': LEDGER(['B-1', 'B-2', 'B-2']), 'workflow-bugs.md': LEDGER(['WB-1']) });
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', 'bugs.md', 'workflow-bugs.md');
  git(dir, 'commit', '-q', '-m', 'ledgers, B-2 already doubled');
  git(dir, 'checkout', '-q', '-b', 'side');
  put(join(dir, 'bugs.md'), LEDGER(['B-3', 'B-1', 'B-2', 'B-2']));
  git(dir, 'commit', '-q', '-am', 'side takes B-3');
  git(dir, 'checkout', '-q', 'main');
  put(join(dir, 'bugs.md'), LEDGER(['B-1', 'B-2', 'B-2', 'B-3']));
  git(dir, 'commit', '-q', '-am', 'main takes B-3 too, at the other end');
  const sh = (command: string): number | null => runHook(hookFile, dir, bashOf(command, dir)).status;
  const before = snapshot(dir);
  const merge = sh('git merge side');
  // git freshens an object it finds (its time touched, its bytes the same): an object that was there is no write
  const mergeWrote = writtenSince(dir, before).filter((f) => !(f.startsWith('.git/objects/') && before.has(f))).join(',');
  put(join(dir, 'workflow-bugs.md'), LEDGER(['WB-1', 'WB-1']));
  git(dir, 'add', 'workflow-bugs.md');
  const doubled = sh('git commit -m "a WB-1 copy"');
  put(join(dir, 'workflow-bugs.md'), LEDGER(['WB-2', 'WB-1']));
  git(dir, 'add', 'workflow-bugs.md');
  const staged = snapshot(dir);
  const fresh = sh('git commit -m "WB-2"');
  const oldDebt = sh('git commit --allow-empty -m x');
  const commitWrote = writtenSince(dir, staged).join(',');
  return verdicts('ledger-ids', [
    ['a merge that puts one new ID on two rows', merge, 2],
    ['a commit that copies a row', doubled, 2],
    ['a commit that adds a new ID', fresh, 0],
    ['a double HEAD already holds is old debt (B-2)', oldDebt, 0],
    ['a merge of a branch that adds nothing doubled', sh('git merge main'), 0],
    ['a merge abort', sh('git merge --abort'), 0],
    ['something else entirely', sh('git status'), 0],
    ['the merge judge adds no file and changes none but an object it freshens (the write trap)', mergeWrote, ''],
    ['the commit judge writes nothing (the write trap)', commitWrote, ''],
  ]);
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'ledger-ids', hook, selftest);
