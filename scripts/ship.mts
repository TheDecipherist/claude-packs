#!/usr/bin/env node
// `npm run ship [-- --minor|--major] [--dry-run]` (KWB-455): a kit change ends merged to main, version bumped, pushed to GitHub and
// published to npm, in one command (the user's decision of 2026-12-19, the standing yes to publish the kit after each change).
// It is the release (scripts/release.mts and its steps, never copied) with what comes before and after it:
//   a clean tree and the kit lock; a change stated by the branch (docs/changes/<topic>.md, KWB-574); origin/main merged into the
//   branch (never a rebase; a conflict stops it, loudly); the CHANGELOG section written from those files, which it removes; the gate against that tag (build, check, test:changed);
//   then the release: version, generators (and the noop pin when it differs), landing main, npm publish, tag, GitHub release;
//   then the proof: ls-remote and `npm view`. Each step skips itself when done, so a stopped ship is finished by running it again.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { put, readText } from '../packs/base/hooks/lib/files.mts';
import { isMain } from '../packs/base/hooks/lib/hook-log.mts';
import type { Env } from '../packs/base/hooks/lib/types.d.mts';
import { acquire, describe, lockCommand } from '../lib/kit-lock.mts';
import { release } from './release.mts';
import { factsOf, git, gitDo, releaseContext, remoteArgs, trunkRef, type Ctx } from './release-state.mts';
import { HOW, changesFiles, releaseDraft, statedBy, unstated } from './changelog.mts';
import { foldSections, lastTag, parseShipArgs, shipTodo, unpublishedSections, withDraft, type ShipOptions } from './ship-plan.mts';
import { shipEnv, tokensIn } from './ship-env.mts';
import { mainCheckout, updateProjects } from './ship-projects.mts';
import { leaveMainCheckout } from './ship-checkout.mts';

const KIT = fileURLToPath(new URL('..', import.meta.url));
/** The kit's one way to start its tests (scripts/run-tests.mts: the preload, files that run alone, no nested test context). */
const RUN_TESTS = fileURLToPath(new URL('./run-tests.mjs', import.meta.url));
/** The load governor's door: the gate's tests take their share of the machine and run that many files at once (KWB-658). */
const GOVERNED = fileURLToPath(new URL('../packs/base/tools/governed.mjs', import.meta.url));
type Say = (line: string) => void;

/** The gate: build, the type check, then the tests the changes reach against the last release tag, all output kept in a file whose
 *  tail names what is red. quiet-test keeps a window or browser off the desktop where the project has it. */
export function gateFor(root: string, tag: string | null): string[] {
  const quiet = existsSync(join(root, '.claude/tools/quiet-test.mjs')) ? ['node', '.claude/tools/quiet-test.mjs'] : [];
  const picker = ['node', GOVERNED, '--for', 'test', '--', ...quiet, 'node', 'scripts/test-changed.mjs', '--base', tag ?? 'origin/main'];
  // A red is read, not shrugged off: the test files named in it run again alone, one at a time (the kit's rule: after a red, run again only
  // what failed), and only a file that fails alone too is a red gate (a timing test that fails beside five others and passes alone is
  // load, KWB-469). A red with no test file named (a build, the type check) stops here. The files are the run's own list of test
  // files (run-tests.mts, KWB-596), never the `test at` lines: for a contract test those name the helper, which runs nothing alone.
  const rerun = `CLAUDE_PACKS_TEST_CORES=1 node ${existsSync(join(root, '.claude/tools/quiet-test.mjs')) ? '.claude/tools/quiet-test.mjs node ' : ''}${RUN_TESTS} $failed`;
  const script = 'mkdir -p build && rm -f build/ship-gate.failed && { npm run build && npm run check && CLAUDE_PACKS_FAILED_TO="$PWD/build/ship-gate.failed" "$@"; } > build/ship-gate.log 2>&1 || { '
    + "unmapped=$(grep '^! ' build/ship-gate.failed 2>/dev/null); "
    + '[ -z "$unmapped" ] || { tail -n 80 build/ship-gate.log; echo "$unmapped"; echo "a failure with no test file to run again is red (the whole output: build/ship-gate.log)"; exit 1; }; '
    + "failed=$(sort -u build/ship-gate.failed 2>/dev/null); "
    + '[ -n "$failed" ] || { tail -n 80 build/ship-gate.log; echo "(the whole output: build/ship-gate.log)"; exit 1; }; '
    + `echo "re-running alone: $failed"; ${rerun} > build/ship-gate-rerun.log 2>&1 || { tail -n 80 build/ship-gate-rerun.log; echo "(failed alone too; the whole output: build/ship-gate-rerun.log)"; exit 1; }; }`;
  return ['sh', '-c', script, 'sh', ...picker];
}

/** The noop pin, when the generated manifest differs from it: the pin is written and committed. */
function pinNoop(ctx: Ctx, log: Say): void {
  const run = (args: string[]): number | null => spawnSync('node', ['scripts/noop-pin.mts', ...args], { cwd: ctx.root, env: { ...ctx.env }, encoding: 'utf8' }).status;
  if (run(['--check']) === 0) return;
  if (run([]) !== 0) throw new Error('node scripts/noop-pin.mts failed');
  const pin = 'test/fixtures/noop/pinned-manifest.json';
  const done = gitDo(ctx, ['add', '--', pin]).ok && gitDo(ctx, ['commit', '-m', 'ship: the noop pin', '--', pin]).ok;
  if (!done) throw new Error('committing the noop pin failed');
  log('  pinned the noop manifest');
}

/** The ship's steps around the release; 0 when it is done (or planned), 2 when it is refused or stopped. */
export function ship(options: ShipOptions, baseEnv: Env, log: Say, error: Say): number {
  const { env, missing, done } = shipEnv(baseEnv);
  try {
    if (missing.length > 0 && !options.dryRun) { error(`ship refused: ${missing.join(' and ')} not found in the environment or ~/.env`); return 2; }
    const ctx: Ctx = releaseContext({ root: options.root, kind: options.kind, dryRun: options.dryRun, date: options.date }, env);
    if (git(ctx, ['status', '--porcelain', '--untracked-files=no']) !== '') { error('ship refused: the tree has uncommitted changes: the gate judges committed work'); return 2; }
    const fetched = [gitDo(ctx, remoteArgs(ctx, 'fetch', ctx.target, `+refs/heads/main:refs/remotes/${trunkRef(ctx)}`)), gitDo(ctx, remoteArgs(ctx, 'fetch', ctx.target, '+refs/tags/*:refs/tags/*'))];
    const bad = fetched.find((f) => !f.ok);
    if (bad) { error(`ship stopped: fetching from GitHub failed: ${bad.text}`); return 2; }
    const trunk = trunkRef(ctx);
    const facts = factsOf(ctx);
    const tag = lastTag(git(ctx, ['tag', '-l', 'v*']).split('\n'));
    const changelogFile = join(ctx.root, 'CHANGELOG.md');
    const todo = shipTodo({
      trunkInBranch: gitDo(ctx, ['merge-base', '--is-ancestor', trunk, 'HEAD']).ok,
      sectionPresent: new RegExp(`^## ${facts.target.replace(/\./g, '\\.')}(\\s|$)`, 'm').test(readText(changelogFile) ?? ''),
      landed: facts.landed,
    });
    log(`${options.dryRun ? 'plan: ' : ''}ship ${facts.name} ${facts.base} -> ${facts.target} (${options.kind}) from ${facts.branch}; last release ${tag ?? 'none'}`);
    if (!options.dryRun && todo.includes('lock')) {
      const got = acquire(ctx.root, baseEnv.CLAUDE_CODE_SESSION_ID ?? `ship-${process.pid}`);
      if ('held' in got) { error(`ship refused: the kit lock is ${describe(got.held.lock, got.held.l)}`); return 2; }
    }
    if (todo.includes('draft')) {
      // before the merge, so a refusal leaves the branch as it was
      const why = unstated(statedBy(ctx.root, trunk, ctx.env), readText(changelogFile) ?? '', git(ctx, ['show', `${trunk}:CHANGELOG.md`]));
      if (why !== '') { error(`ship refused: ${why}: ${HOW}`); return 2; }
    }
    if (todo.includes('merge')) {
      if (options.dryRun) log(`would merge ${trunk} into ${facts.branch}`);
      else {
        const merged = gitDo(ctx, ['merge', '--no-edit', trunk]);
        if (!merged.ok) { gitDo(ctx, ['merge', '--abort']); error(`ship stopped: merging ${trunk} into ${facts.branch} conflicts; nothing was changed:\n${merged.text}`); return 2; }
        log(`merged ${trunk} into ${facts.branch}`);
      }
    }
    if (todo.includes('draft')) {
      const changelog = readText(changelogFile) ?? '';
      const folded = foldSections(changelog, unpublishedSections(changelog, git(ctx, ['tag', '-l', 'v*']).split('\n'), facts.target));
      const files = changesFiles(ctx.root);
      const draft = releaseDraft(facts.target, facts.branch, files.map((f) => [f, readText(join(ctx.root, f)) ?? ''] as const), folded.bodies);
      if (options.dryRun) { log(`would write the CHANGELOG section for ${facts.target}:\n${draft}`); return 0; }
      put(changelogFile, withDraft(folded.text, facts.target, draft).text);
      if (folded.bodies.length > 0) log(`took ${folded.bodies.length} unpublished CHANGELOG section(s) into ${facts.target}`);
      const paths = ['CHANGELOG.md', ...files];
      const made = (files.length === 0 || gitDo(ctx, ['rm', '-q', '--', ...files]).ok) && gitDo(ctx, ['add', '--', 'CHANGELOG.md']).ok
        && gitDo(ctx, ['commit', '-m', `ship ${facts.target}: the CHANGELOG`, '--', ...paths]).ok;
      if (!made) { error('ship stopped: committing the CHANGELOG failed'); return 2; }
      log(`wrote the CHANGELOG section for ${facts.target}`);
    }
    const code = release({ ...ctx, gate: gateFor(ctx.root, tag), after: { generators: () => pinNoop(ctx, log) } }, env, log, error);
    if (options.dryRun && code === 0 && options.projects) updateProjects(ctx.root, facts.target, baseEnv, {}, log, true);
    if (code !== 0 || options.dryRun) return code;
    const proved = prove(ctx, facts.target, log, error);
    // before the projects update: they install from this checkout (KWB-544). A release already proved is not failed by it
    if (proved === 0) leaveMainCheckout(mainCheckout(ctx.root), git(ctx, ['rev-parse', 'HEAD']), env, log, error);
    if (proved === 0 && options.projects) updateProjects(ctx.root, facts.target, baseEnv, tokensIn(baseEnv), log);
    return proved;
  } finally { done(); }
}

/** The proof: GitHub's main and tag by ls-remote, the version on npm by `npm view`, and the checkout's own head. */
function prove(ctx: Ctx, version: string, log: Say, error: Say): number {
  const main = git(ctx, remoteArgs(ctx, 'ls-remote', ctx.target, 'refs/heads/main')).split(/\s/)[0] ?? '';
  const tagLine = git(ctx, remoteArgs(ctx, 'ls-remote', ctx.target, `refs/tags/v${version}`));
  const view = spawnSync('npm', ['view', '@thedecipherist/claude-packs', 'version'], { cwd: ctx.root, encoding: 'utf8', env: { ...ctx.env } }).stdout.trim();
  const head = git(ctx, ['rev-parse', 'HEAD']);
  const problems = [main !== head && `GitHub's main (${main.slice(0, 7) || 'none'}) is not this branch's head (${head.slice(0, 7)})`, tagLine === '' && `GitHub has no tag v${version}`, view !== version && `npm has ${view || 'nothing'}, not ${version}`]
    .filter((p): p is string => typeof p === 'string');
  if (problems.length > 0) { error(`ship not proved:\n${problems.map((p) => `  - ${p}`).join('\n')}`); return 2; }
  log(`shipped ${version}: GitHub main ${main.slice(0, 7)}, tag v${version}; npm @thedecipherist/claude-packs ${view}`);
  return 0;
}

if (isMain(import.meta.url)) {
  const options = parseShipArgs(process.argv.slice(2), KIT, new Date());
  if (typeof options === 'string') { console.error(options); process.exit(2); }
  let code = 1;
  try { code = ship(options, process.env, console.log, console.error); } catch (e) { console.error(e instanceof Error ? e.message : String(e)); }
  if (code === 0 && !options.dryRun && process.env.CLAUDE_CODE_SESSION_ID) lockCommand('release', options.root, { session: process.env.CLAUDE_CODE_SESSION_ID ?? null });
  process.exit(code);
}
