// time-guard's selftest rows for the kit-faults work order's W2 (KWB-314 to KWB-319): where a call works, the claim and its end,
// the clocks, and a project whose agents never commit. Each row plants the fault's input; its twin that is still told (two live
// agents in one worktree, a worktree really quiet, a Bash call really slow) is in time-guard-selftest.mts.
import { utimesSync } from 'node:fs';
import { join } from 'node:path';
import { toJson } from './json.mts';
import { git, put, scratchProject } from './selftest.mts';
import type { RunOptions } from '../time-guard.mts';
import { DEFAULTS, readOnlyCommand } from './time-findings.mts';
import { placeOf, readLate, scanNow, unsavedMin } from './time-state.mts';
import type { GuardState } from './time-state.mts';
import type { HookEvent, VerdictRow } from './types.d.mts';

type Call = (event: HookEvent, extra: Partial<RunOptions>) => string[];
const MINUTE_S = 60;
const T0 = 5000;

const post = (who: string, input: Record<string, unknown>, tool = 'Bash'): HookEvent =>
  ({ hook_event_name: 'PostToolUse', tool_name: tool, agent_id: who, tool_input: input });

/** The rows, pushed onto the selftest's own; `dir` is the selftest's project (its agent ledger is written there). */
export function extraRows(rows: VerdictRow[], dir: string, call: Call): void {
  const told = (label: string, said: readonly string[], want: boolean): void => { rows.push([label, said.length > 0 ? 1 : 0, want ? 1 : 0]); };
  const at = (state: GuardState, now: number, extra: Partial<RunOptions> = {}): Partial<RunOptions> => ({ state, now, rows: [], commitMin: 1, ...extra });
  const wt = (name: string): string => `/x/.claude/worktrees/${name}`;

  // KWB-318: a foreground agent's call lasts as long as its work
  told('KWB-318: a foreground Agent call of 12 min is no slow call',
    call({ ...post('main', { description: 'x' }, 'Agent'), tool_use_id: 'g1' }, { now: T0 + 12 * MINUTE_S, state: { starts: { g1: T0 } }, rows: [] }), false);
  // KWB-314: a path a command only names is no worktree it works in
  const named: GuardState = {};
  call(post('aA', { file_path: `${wt('own')}/a.cpp` }, 'Write'), at(named, T0));
  call(post('aB', { file_path: `${wt('mine')}/b.cpp` }, 'Write'), at(named, T0 + 60));
  told("KWB-314: a look at another agent's worktree from one's own says nothing",
    call({ ...post('aB', { command: `ls ${wt('own')}/build` }), cwd: wt('mine') }, at(named, T0 + 90)), false);
  const ages = (w: string): number => (w.endsWith('/far') ? 500 : 5);
  told("KWB-314: a configure that names another worktree's sources in a -D option reads its own clock",
    call({ ...post('aB', { command: `cmake -S . -B out -DSRC=${wt('far')}/juce` }), cwd: wt('mine') }, at(named, T0 + 120, { commitMin: ages })), false);
  // KWB-315: the claim ends with the agent's finish in the kit's ledger
  put(join(dir, '.claude/logs/agents.jsonl'), '{"t":"2026-01-01T00:00:00.000Z","event":"finish","agent":"done1","type":"general-purpose","reply":1}\n');
  const handed: GuardState = {};
  call(post('done1', { file_path: `${wt('handed2')}/a.cpp` }, 'Write'), at(handed, T0));
  told("KWB-315: a successor a minute after its predecessor's finish takes the worktree",
    call(post('next1', { file_path: `${wt('handed2')}/b.cpp` }, 'Write'), at(handed, T0 + 60)), false);
  // KWB-655: a finish ends a claim until the same id is heard from again (a resume keeps the agent's id)
  const finish = (who: string, atS: number): string =>
    `${toJson({ t: new Date(atS * 1000).toISOString(), event: 'finish', agent: who })}\n`;
  put(join(dir, '.claude/logs/agents.jsonl'), finish('done1', Date.UTC(2026, 0, 1) / 1000) + finish('res1', T0 + 30));
  const resumed: GuardState = {};
  call(post('res1', { file_path: `${wt('rooms')}/a.cpp` }, 'Write'), at(resumed, T0));
  told('KWB-655: an agent resumed after its finish row writes in its own worktree', call(post('res1', { file_path: `${wt('rooms')}/b.cpp` }, 'Write'), at(resumed, T0 + 60)), false);
  told('KWB-655: and another id writing there is still told', call(post('new1', { file_path: `${wt('rooms')}/c.cpp` }, 'Write'), at(resumed, T0 + 90)), true);
  // KWB-656: the two looks that claimed other agents' worktrees
  for (const [name, looked] of [
    ['chorus', "git log --oneline -1 | cut -c1-100; ls out/*.txt | xargs -n1 basename; git show HEAD:d.md | grep -n 'round 12' | tail -6"],
    ['rooms2', 'cat times.txt; ls -l *.part; date +%T; B=/x/e; ls $B | grep bar; for f in *-R7.txt; do n=${f%-R7.txt}; [ $n = bar ] && continue; r=$B/$n; echo "$n"; diff <(sed s/R6/S/g $r) <(sed s/R7/S/g $f) | grep -c x; done; cat k.py'],
  ] as const) {
    const seen: GuardState = {};
    call(post('union', { command: `cd ${wt(name)} && ${looked}` }), at(seen, T0));
    told(`KWB-656: ${name}: looks claim nothing, so the worktree's own agent is not told`, call(post('owner', { file_path: `${wt(name)}/a.py` }, 'Write'), at(seen, T0 + 60)), false);
  }
  // KWB-656: a `cd` claims only for what comes after it: looks claim nothing, a write does
  for (const [label, after, claims] of [
    ['git log, status, show and ls after a cd claim nothing', 'git log -1 && git status --short && ls build/evidence && git show HEAD:docs/a.md', false],
    ['a redirect after a cd claims', 'echo a > f', true],
  ] as const) {
    const led: GuardState = {};
    call(post('first', { command: `cd ${wt('led')} && ${after}` }), at(led, T0));
    told(`KWB-656: ${label}`, call(post('second', { file_path: `${wt('led')}/b.py` }, 'Write'), at(led, T0 + 60)), claims);
  }
  rows.push(['KWB-656: xargs of a program that writes is no look', readOnlyCommand('ls | xargs rm -f'), false]);
  rows.push(['KWB-656: date -s writes', readOnlyCommand('cd x && date -s 12:00'), false]);
  rows.push(['KWB-656: a loop that runs a build is no look', readOnlyCommand('for f in a b; do make $f; done'), false]);
  // KWB-316: a look with a quoted pipe is a look; a fresh agent's first call is not quiet; a Read claims nothing
  rows.push(['KWB-316: a grep whose quoted pattern holds a pipe only looks', readOnlyCommand("cd x && grep -n 'a\\|b' f.cpp"), true]);
  told("KWB-316: an agent's first call in a worktree made from an old commit is not quiet",
    call(post('fresh', { command: `cd ${wt('old')} && make` }), at({}, T0, { commitMin: 147 })), false);
  told('KWB-316: a Read in a worktree says nothing of its clocks',
    call(post('reader', { file_path: `${wt('old')}/a.md` }, 'Read'), at({}, T0, { commitMin: 147 })), false);
  // KWB-319: a project whose agents never commit tells an agent to hand its work over, not to commit
  const handOver: GuardState = {};
  const noGit = { cfg: { ...DEFAULTS, agentsCommit: false } };
  call(post('ng', { command: `cd ${wt('ng')} && make` }), at(handOver, T0 - 5400, { commitMin: 5, ...noGit }));
  const said = call(post('ng', { command: `cd ${wt('ng')} && make` }), at(handOver, T0, { commitMin: 90, ...noGit })).join(' ');
  rows.push(['KWB-319: an agent of a project whose agents never commit is told to tell its lead, never to commit', /tell your lead/.test(said) && !/git commit/.test(said), true]);
  // KWB-365: the controller is not told of a worktree the project names to leave alone, and is still told of the others
  const scanCfg = { cfg: { ...DEFAULTS, ignoreWorktrees: ['W12-*'] } };
  const lead: HookEvent = { hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_input: { command: 'ls' } };
  told('KWB-365: a stalled worktree the project names to leave alone is not told', call(lead, at({}, T0, { worktrees: { [wt('W12-panel')]: 1444 }, ...scanCfg })), false);
  told('KWB-365: and a stalled worktree it does not name still is', call(lead, at({}, T0, { worktrees: { [wt('W13-voices')]: 90 }, ...scanCfg })), true);
  // KWB-317: the unsaved clock reads when a file changed on this disk, not the mtime a copy kept
  const repo = scratchProject({ 'a.txt': 'one\n' });
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'add', 'a.txt');
  git(repo, 'commit', '-q', '-m', 'base');
  const copied = join(repo, 'copied.md');
  put(copied, 'x\n');
  const now = Date.now() / 1000;
  utimesSync(copied, now - 1444 * MINUTE_S, now - 1444 * MINUTE_S);
  rows.push(['KWB-317: a file copied in just now, keeping a day-old mtime, is unsaved for minutes, not a day', Math.round(unsavedMin(repo, now, process.env, 0) ?? -1) < 5, true]);
  // KWB-387: an agent stopped with its session keeps no claim; a live agent of the same session still does, and the advice names the trunk
  const asIn = (session: string, who: string, command: string): HookEvent => ({ ...post(who, { command }), session_id: session });
  const owned: GuardState = {};
  call(asIn('S1', 'dead1', `cd ${wt('dead')} && make`), at(owned, T0));
  told('KWB-387: a live agent of the same session writing in the claimed worktree is still told', call(asIn('S1', 'live2', `cd ${wt('dead')} && make`), at(owned, T0 + 60)), true);
  told("KWB-387: an agent of a new session writing in a worktree the old session's agent claimed (a minute ago, no finish logged) is not told",
    call(asIn('S2', 'next2', `cd ${wt('dead')} && make`), at(owned, T0 + 120)), false);
  const trunkRepo = scratchProject();
  git(trunkRepo, 'init', '-q', '-b', 'work/2.0.0-release');
  const advice = call(asIn('S1', 'live3', `cd ${wt('dead')} && make`), at({ owner: { [wt('dead')]: 'dead1' }, session: { dead1: 'S1' }, seen: { dead1: T0 } }, T0 + 60, { place: placeOf(trunkRepo, {}) })).join(' ');
  rows.push(["KWB-387: the advice starts the agent's worktree from the repo's trunk, the branch its main checkout is on", /worktrees\/<yours> work\/2\.0\.0-release\)/.test(advice), true]);
  // KWB-461: an agent is registered by the worktree its writes land in, never by the folder its session started in
  const began: GuardState = {};
  call({ ...post('start1', { command: `printf x > ${wt('moved')}/a.txt` }), cwd: wt('began') }, at(began, T0));
  told("KWB-461: a worktree is not used by another agent when that agent only began its session there and wrote in another",
    call(post('other1', { file_path: `${wt('began')}/b.cpp` }, 'Write'), at(began, T0 + 60)), false);
  told('KWB-461: the worktree its writes landed in is still its own: a second agent writing there is told',
    call(post('other2', { file_path: `${wt('moved')}/c.cpp` }, 'Write'), at(began, T0 + 90)), true);
  // KWB-461: untracked files another branch left are no work this session owes a save; its own are
  const left = scratchProject({ 'a.txt': 'one\n' });
  git(left, 'init', '-q', '-b', 'main');
  git(left, 'add', 'a.txt');
  git(left, 'commit', '-q', '-m', 'base');
  put(join(left, 'leftover.md'), 'x\n');
  const later = Date.now() / 1000 + 600;
  rows.push(['KWB-461: a worktree whose only change is an untracked leftover is clean', unsavedMin(left, later, process.env) === null, true]);
  rows.push(['KWB-461: an untracked file written since the session first worked there is unsaved', unsavedMin(left, later, process.env, Date.now() / 1000 - 60) !== null, true]);
  // KWB-451: the controller is told of a stalled worktree once, not at every scan while it stays as it was; a new one is, and so is the old one after a long while
  const fresh: GuardState = {};
  const stalled = (extra: Record<string, number>, ageOfOne: number): Partial<RunOptions> => ({ worktrees: { [wt('W17S')]: ageOfOne, ...extra } });
  told('KWB-451: the first scan of a stalled worktree is told', call(lead, at(fresh, T0, stalled({}, 1471))), true);
  told('KWB-451: the same worktree at the next scan, 16 min on and unchanged, is not told again', call(lead, at(fresh, T0 + 16 * MINUTE_S, stalled({}, 1487))), false);
  told('KWB-451: a second worktree new in the list is told', call(lead, at(fresh, T0 + 32 * MINUTE_S, stalled({ [wt('W18VC')]: 45 }, 1503))), true);
  told('KWB-451: the first, still stalled after four hours, is told again', call(lead, at(fresh, T0 + 300 * MINUTE_S, stalled({}, 1771))), true);
  // KWB-451: the scan counts tracked changes, never a worktree whose only change is an untracked file
  const proj = scratchProject({ 'a.txt': 'one\n' });
  const place = placeOf(proj, { ...process.env, TMPDIR: proj });
  for (const [name, change] of [['W17S', 'tracked'], ['W17U', 'untracked']] as const) {
    const dir = join(proj, '.claude/worktrees', name);
    put(join(dir, 'a.txt'), 'one\n');
    git(dir, 'init', '-q', '-b', 'main');
    git(dir, 'add', 'a.txt');
    git(dir, 'commit', '-q', '-m', 'base');
    put(join(dir, change === 'tracked' ? 'a.txt' : 'frame.png'), 'two\n');
  }
  scanNow(place, Date.now() / 1000 + 40 * MINUTE_S);
  const list = (readLate(place)?.list ?? []).join(' ');
  rows.push(['KWB-451: the scan lists a worktree holding a tracked change unsaved for long', list.includes('W17S'), true]);
  rows.push(['KWB-451: the scan leaves out a worktree whose only change is an untracked file', list.includes('W17U'), false]);
  // KWB-450: a brief that declares a shared worktree lets several agents write in it; without the line the second is told
  const brief = (text: string): HookEvent => ({ hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_input: { prompt: text } });
  const ours = (name: string): string => join(dir, '.claude/worktrees', name);   // a name or a relative path declares this project's worktree
  const shared: GuardState = {};
  call(brief('Work in the research worktree.\nshared worktree: .claude/worktrees/W18VC\nCommit by name.'), at(shared, T0));
  call(post('r1', { file_path: `${ours('W18VC')}/a.md` }, 'Write'), at(shared, T0 + 10));
  told('KWB-450: a second agent writing in a worktree its brief declares shared is not told it is used by another', call(post('r2', { file_path: `${ours('W18VC')}/b.md` }, 'Write'), at(shared, T0 + 20)), false);
  call(post('r3', { file_path: `${wt('other')}/c.md` }, 'Write'), at(shared, T0 + 26));
  told('KWB-450: a worktree with no declaration still tells the second agent', call(post('r4', { file_path: `${wt('other')}/d.md` }, 'Write'), at(shared, T0 + 30)), true);
  // KWB-654: a look claims nothing, so it never makes the worktree's own agent "another"; a resumed agent keeps its id and its claim
  const own: GuardState = {};
  const looks = `cd ${wt('b2949')} && git reflog show --date=iso HEAD | head -15; echo ---; git reflog show work/x | tail -8`;
  call(post('kitAgent', { command: looks }), at(own, T0));
  told('KWB-654: the agent whose worktree another only ran git reflog in is not told it is used', call(post('dyn', { file_path: `${wt('b2949')}/a.py` }, 'Write'), at(own, T0 + 60)), false);
  told('KWB-654: and resumed later under the same id it is not told either', call(post('dyn', { command: `cd ${wt('b2949')} && make` }), at(own, T0 + 3 * MINUTE_S)), false);
  told('KWB-654: a second live agent that writes there, on whatever branch, still is', call(post('two', { command: `cd ${wt('b2949')} && git switch -c other` }), at(own, T0 + 4 * MINUTE_S)), true);
  rows.push(['KWB-654: reflog, ps, sed -n, rev-list and the load question only look',
    readOnlyCommand('cd x && git reflog; git rev-list -1 HEAD; ps aux | sed -n 1,5p; node /p/.claude/tools/load.mjs ask --for test'), true]);
  rows.push(['KWB-654: expiring a reflog writes', readOnlyCommand('cd x && git reflog expire --all'), false]);
  rows.push(['KWB-654: sed -i writes', readOnlyCommand("cd x && sed -i 's/a/b/' f"), false]);
  // KWB-652: a worktree is its absolute path; another repository's worktree of the same name is another worktree
  const two: GuardState = {};
  const lib = '/y/.claude/worktrees/wsp-rooms';
  call(post('w1', { file_path: `${wt('wsp-rooms')}/a.cpp` }, 'Write'), at(two, T0));
  told("KWB-652: a cd into another repository's worktree of a taken name is not told", call(post('w2', { command: `cd ${lib} && make` }), at(two, T0 + 60)), false);
  told('KWB-652: and a second agent writing in that same other worktree is', call(post('w3', { file_path: `${lib}/b.cpp` }, 'Write'), at(two, T0 + 90)), true);
  call(post('r5', { file_path: '/y/.claude/worktrees/W18VC/a.md' }, 'Write'), at(shared, T0 + 40));
  told("KWB-652: a declared share is this project's, not another repository's worktree of that name",
    call(post('r6', { file_path: '/y/.claude/worktrees/W18VC/b.md' }, 'Write'), at(shared, T0 + 50)), true);
}
