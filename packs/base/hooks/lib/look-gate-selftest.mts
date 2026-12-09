// look-gate's selftest, kept apart so the hook stays small: a real repo with a trunk and a branch that changes a look's code. The
// landing is refused with no report, a failing one and a stale one (the code changed after it), and passes with a fresh passing
// one; a branch that changed no look code lands; a merge of the trunk itself is no landing; after a build the due look is named.
// KWB-376: a passing report lands only with its detail census, every element of the picture present (an icon or a display
// missing, a type shown as a number, no census at all, or a census whose plants were never seen red refuses). Each passing branch
// carries the user's stop (KWB-394); the stop's own rows are look-gate-stop-selftest.mts.
import { join } from 'node:path';
import { gitOut } from './git-run.mts';
import { toJson } from './json.mts';
import { FRAME } from './look-frame.mts';
import { STATES } from './look-states.mts';
import { stopRows } from './look-gate-stop-selftest.mts';
import { trunkRows } from './look-gate-trunk-selftest.mts';
import { commitFiles, git, put, runHook, scratchProject, verdicts } from './selftest.mts';

const LOOKS = { looks: [{ name: 'home', reference: 'design/reference/home.webp', code: ['src/ui/**'] }] };
/** A census of the picture's elements, each present, and its plants seen red (KWB-376). */
const CENSUS = {
  census: { 'filter icon': { kind: 'icon', present: true }, 'cutoff display': { kind: 'display', present: true }, 'osc type': { kind: 'type-name', present: true, shows: 'name' },
    'side tab': { kind: 'component', present: true, side_by_side: 'build/evidence/looks/home-tab.png' } },
  census_plants: { 'icon-missing': 'red', 'display-missing': 'red', 'type-as-number': 'red' },
  ...STATES,
  ...FRAME,
};
const withRow = (name: string, row: Record<string, unknown>) => ({ ...CENSUS, census: { ...CENSUS.census, [name]: row } });

export function selftest(hook: string): number {
  const dir = scratchProject({ 'src/ui/Card.cpp': 'v1\n', 'src/core/Engine.cpp': 'e1\n', 'design/reference/home.webp': 'x' }, LOOKS);
  const commit = (msg: string, files: Record<string, string>): void => commitFiles(dir, msg, files);
  const head = (): string => (gitOut(['rev-parse', 'HEAD'], { cwd: dir, env: process.env }) ?? '').trim();
  const key = (): string => runHook(hook, dir, null, ['--key', 'home']).stdout.trim();
  const report = (verdict: string, census: object = CENSUS): string => toJson({ reference: 'design/reference/home.webp', code: key(), verdict, ...census });
  // KWB-394: a landing that changed the look needs the user's stop for its code, beside the report
  const stop = (): string => toJson({ look: 'home', code: key(), by: 'user', at: '2026-12-04T00:00:00Z', references: ['design/reference/home.webp'], waivers: [], said: '' });
  const STOP = 'build/evidence/looks/home.stop.json';
  const legacy = (verdict: string): string => toJson({ reference: 'design/reference/home.webp', commit: head(), verdict, ...CENSUS });
  const event = (name: string, command: string) => ({ hook_event_name: name, tool_name: 'Bash', tool_input: { command }, cwd: dir });
  const land = (branch: string): number | null => runHook(hook, dir, event('PreToolUse', `git merge --ff-only ${branch}`)).status;
  const saidAfter = (command: string): string => runHook(hook, dir, event('PostToolUse', command)).stdout;
  git(dir, 'init', '-q', '-b', 'main');
  commit('base', {});
  git(dir, 'switch', '-q', '-c', 'work/engine');
  commit('engine only', { 'src/core/Engine.cpp': 'e2\n' });
  git(dir, 'switch', '-q', '-c', 'work/ui', 'main');
  commit('ui change', { 'src/ui/Card.cpp': 'v2\n' });
  git(dir, 'switch', '-q', '-c', 'work/ui-fail');
  commit('failing report', { 'build/evidence/looks/home.json': report('fail') });
  git(dir, 'switch', '-q', '-c', 'work/ui-pass', 'work/ui');
  commit('passing report', { 'build/evidence/looks/home.json': report('pass'), [STOP]: stop() });
  const row = (limit: boolean) => ({ reference: -0.062, ...(limit ? { limit: 0.026 } : { best_fit: 0.03 }), reason: 'a shadow only darkens' });
  const holding = (rows: Record<string, unknown>): string => toJson({ reference: 'design/reference/home.webp', code: key(), verdict: 'pass', held_out: rows, ...CENSUS });
  const census = (branch: string, msg: string, body: object): void => {
    git(dir, 'switch', '-q', '-c', branch, 'work/ui');
    commit(msg, { 'build/evidence/looks/home.json': report('pass', body) });
  };
  census('work/ui-no-census', 'a pass on measures alone, no census', {});
  census('work/ui-icon-gone', 'an icon missing', withRow('filter icon', { kind: 'icon', present: false }));
  census('work/ui-display-gone', 'a display missing', withRow('cutoff display', { kind: 'display', present: false }));
  census('work/ui-type-number', 'a type shown as a number', withRow('osc type', { kind: 'type-name', present: true, shows: 'number' }));
  census('work/ui-plant-unseen', 'the census plants never seen red', { ...STATES, ...FRAME, census: CENSUS.census, census_plants: { 'icon-missing': 'red' } });
  const { census: rows, census_plants: plants } = CENSUS;
  const staged = { 'fresh-open': STATES.states['fresh-open'], 'factory-presets': STATES.states['factory-presets'] };
  census('work/ui-staged-only', 'KWB-423: only a staged state measured', { census: rows, census_plants: plants, ...FRAME });
  census('work/ui-no-fresh-open', 'KWB-423: the fresh-open state not measured', { census: rows, census_plants: plants, ...FRAME, ...STATES, states: { 'factory-presets': staged['factory-presets'], staged: staged['fresh-open'] } });
  census('work/ui-preset-units', 'KWB-423: a factory preset whose units are raw', { census: rows, census_plants: plants, ...FRAME, ...STATES, states: { ...staged, 'factory-presets': { ...staged['factory-presets'], units: 'fail' } } });
  census('work/ui-presets-partial', 'KWB-423: 3 of 12 factory presets measured', { census: rows, census_plants: plants, ...FRAME, ...STATES, states: { ...staged, 'factory-presets': { ...staged['factory-presets'], checked: 3 } } });
  census('work/ui-states-plant-unseen', 'KWB-423: the staged-only plant never seen red', { census: rows, census_plants: plants, ...FRAME, states: STATES.states, states_plants: {} });
  // KWB-433: the page's work, measured: nothing repaints idle, an edit and a load within budget and touching only what they govern
  const f = FRAME.frame;
  // each carries the user's stop, so the frame rows alone decide (a branch with no stop is refused for that)
  const framed = (branch: string, msg: string, frame: object, plantsSeen: object = FRAME.frame_plants): void => {
    git(dir, 'switch', '-q', '-c', branch, 'work/ui');
    commit(msg, { 'build/evidence/looks/home.json': report('pass', { ...CENSUS, frame, frame_plants: plantsSeen }), [STOP]: stop() });
  };
  framed('work/ui-no-frame', 'KWB-433: no frame rows', {});
  framed('work/ui-idle-paints', 'KWB-433: repaints while idle', { ...f, idle: { repaints: 30 } });
  framed('work/ui-edit-slow', 'KWB-433: an edit over its budget', { ...f, edit: { ...f.edit, p99_ms: 65.8 } });
  framed('work/ui-edit-all', 'KWB-433: an edit updates every control', { ...f, edit: { ...f.edit, updated: 1659 } });
  framed('work/ui-load-relayout', 'KWB-433: a load lays out per control', { ...f, load: { ...f.load, layouts: 54 } });
  framed('work/ui-frame-plant-unseen', 'KWB-433: the update-all plant never seen red', f, {});
  git(dir, 'switch', '-q', '-c', 'work/ui-held-one', 'work/ui');
  commit('one row held out, its limit shown', { 'build/evidence/looks/home.json': holding({ 'card bottom shadow': row(true) }), [STOP]: stop() });
  git(dir, 'switch', '-q', '-c', 'work/ui-held-fit', 'work/ui');
  commit('one row held out on a fit, no limit', { 'build/evidence/looks/home.json': holding({ 'card bottom shadow': row(false) }) });
  git(dir, 'switch', '-q', '-c', 'work/ui-held-many', 'work/ui');
  commit('three rows held out', { 'build/evidence/looks/home.json': holding({ a: row(true), b: row(true), c: row(true) }) });
  git(dir, 'switch', '-q', '-c', 'work/ui-legacy', 'work/ui');
  commit('a report in the old form, with a commit', { 'build/evidence/looks/home.json': legacy('pass'), [STOP]: stop() });
  git(dir, 'switch', '-q', '-c', 'work/ui-stale', 'work/ui-pass');
  commit('ui changed again after the report', { 'src/ui/Card.cpp': 'v3\n' });
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'main');
  const due = saidAfter('node .claude/tools/buildq.mjs ninja -C out');
  const quiet = saidAfter('git status');
  // KWB-386: a build run in another folder built nothing of this branch, though the session's folder is this one
  const elsewhere = saidAfter('cd /somewhere/else/kit && npm run build');
  // KWB-247: a test run through the queue is no build; the look's code did not change, and the hook's 20 git calls cost a second
  const tested = saidAfter('node .claude/tools/quiet-test.mjs node .claude/tools/buildq.mjs ctest --preset dev -R x');
  // KWB-355: the key of a look file written and not yet committed, and the same key once it is committed
  git(dir, 'switch', '-q', '-c', 'work/key', 'main');
  const keyClean = key();
  put(join(dir, 'src/ui/NewKnob.cpp'), 'k1\n');
  const keyWritten = key();
  commit('the new look file', {});
  const keyCommitted = key();
  git(dir, 'switch', '-q', 'main');
  // KWB-401: the merge runs where a `cd` or `-C` before it says, not in the event's folder
  const side = join(dir, '.claude/worktrees/side');
  git(dir, 'worktree', 'add', '-q', side, '-b', 'work/side', 'main');
  const landFrom = (cwd: string, command: string): number | null => runHook(hook, dir, { ...event('PreToolUse', command), cwd }).status;
  return verdicts('look-gate', [
    ['KWB-401: from the trunk\'s checkout, a merge after `cd` into a worktree on a work branch is no landing',
      landFrom(dir, 'cd .claude/worktrees/side && git merge --ff-only work/ui'), 0],
    ['KWB-401: from a worktree, a merge after `cd` into the trunk\'s checkout is a landing', landFrom(side, `cd ${dir} && git merge --ff-only work/ui`), 2],
    ['KWB-401: from a worktree, `git -C <absolute path of the trunk\'s checkout> merge` is a landing', landFrom(side, `git -C ${dir} merge --ff-only work/ui`), 2],
    ['a branch that changed look code and has no report', land('work/ui'), 2],
    ['a failing report', land('work/ui-fail'), 2],
    ['a stale report: its code key is not that of the current code', land('work/ui-stale'), 2],
    ['a fresh passing report', land('work/ui-pass'), 0],
    ['a report in the old form (a commit, no code) still counts', land('work/ui-legacy'), 0],
    ['a passing report holding one row out, with its limit', land('work/ui-held-one'), 0],
    ['a row held out on a fit\'s best, with no limit (KWB-217)', land('work/ui-held-fit'), 2],
    ['more rows held out than the look allows (KWB-217: 14 on one theme)', land('work/ui-held-many'), 2],
    ['KWB-376: a pass on measures alone, with no detail census', land('work/ui-no-census'), 2],
    ['KWB-376: an icon the picture shows is missing', land('work/ui-icon-gone'), 2],
    ['KWB-376: a display the picture shows is missing', land('work/ui-display-gone'), 2],
    ['KWB-376: a typed control shows its type as a number', land('work/ui-type-number'), 2],
    ['KWB-376: a census whose plants were not each seen red', land('work/ui-plant-unseen'), 2],
    ['KWB-423: a report with only a staged state', land('work/ui-staged-only'), 2],
    ['KWB-423: the app\'s fresh-open state not measured', land('work/ui-no-fresh-open'), 2],
    ['KWB-423: a factory preset\'s state fails the units row', land('work/ui-preset-units'), 2],
    ['KWB-423: 3 of 12 factory presets measured', land('work/ui-presets-partial'), 2],
    ['KWB-423: the staged-state-only plant never seen red', land('work/ui-states-plant-unseen'), 2],
    ['KWB-433: a report with no frame rows', land('work/ui-no-frame'), 2],
    ['KWB-433: the page repaints while nothing moves', land('work/ui-idle-paints'), 2],
    ['KWB-433: one edit over its budget (65.8 ms)', land('work/ui-edit-slow'), 2],
    ['KWB-433: one edit updates more controls than read the value', land('work/ui-edit-all'), 2],
    ['KWB-433: one load lays pages out more times than there are pages', land('work/ui-load-relayout'), 2],
    ['KWB-433: the update-all plant never seen red', land('work/ui-frame-plant-unseen'), 2],
    ['a branch that changed no look code', land('work/engine'), 0],
    ['merging the trunk itself is no landing', land('origin/main'), 0],
    ['after a build, the due look is named', /look-gate: this branch changed the code that draws home/.test(due) ? 1 : 0, 1],
    ['KWB-386: a build in another folder (a cd out of the project) says nothing of this branch\'s looks', elsewhere === '' ? 1 : 0, 1],
    ['a command that is no build says nothing', quiet === '' ? 1 : 0, 1],
    ['a test run through the build queue is no build, and says nothing (KWB-247)', tested === '' ? 1 : 0, 1],
    ['KWB-355: a new look file not yet committed changes the key', keyWritten !== keyClean && keyWritten !== '', true],
    ['KWB-355: and the key written before the commit is the key after it', keyWritten === keyCommitted, true],
    ...trunkRows(hook),
    ...stopRows(hook),
  ]);
}
