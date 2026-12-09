// look-gate's stop rows (KWB-394 to 397): a proved look lands only with the user's own stop for its code. No stop, a stop for
// other code, a stop that is not the user's, or one that never accepted a departure the report admits is refused; a look drawn
// from several pictures needs a passing page row for each, and every picture on this machine. No tool call may write a stop or
// run the tool that signs one; a commit message that names the tool is no signing.
import { join } from 'node:path';
import { toJson } from './json.mts';
import { FRAME } from './look-frame.mts';
import { STATES } from './look-states.mts';
import { commitFiles, git, runHook, scratchProject } from './selftest.mts';
import type { VerdictRow } from './types.d.mts';

const PICTURES = ['design/home.webp', 'design/settings.webp'];
const CENSUS = { ...STATES, ...FRAME, census: { 'side tab': { kind: 'component', present: true, side_by_side: 'build/evidence/looks/home-tab.png' } }, census_plants: {} };
const REPORT = 'build/evidence/looks/home.json';
const STOP = 'build/evidence/looks/home.stop.json';

/** A project whose one look is drawn from `references`, with one branch per case, each changing the look's code. */
function project(hook: string, references: readonly string[], onDisk: readonly string[]) {
  const files: Record<string, string> = { 'src/ui/Card.cpp': 'v1\n' };
  for (const r of onDisk) files[r] = 'x';
  const dir = scratchProject(files, { looks: [{ name: 'home', reference: references[0] ?? '', references, code: ['src/ui/**'] }] });
  git(dir, 'init', '-q', '-b', 'main');
  commitFiles(dir, 'base', {});
  const key = (): string => runHook(hook, dir, null, ['--key', 'home']).stdout.trim();
  const branch = (name: string, build: (code: string) => Record<string, string>): void => {
    git(dir, 'switch', '-q', '-c', name, 'main');
    commitFiles(dir, 'ui change', { 'src/ui/Card.cpp': `${name}\n` });
    commitFiles(dir, 'its report and stop', build(key()));
  };
  const land = (name: string): number | null => runHook(hook, dir, { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: `git merge --ff-only ${name}` }, cwd: dir }).status;
  return { dir, branch, land, done: () => git(dir, 'switch', '-q', 'main') };
}

const report = (code: string, extra: object = {}): string => toJson({ reference: PICTURES[0], code, verdict: 'pass', ...CENSUS, ...extra });
const stop = (code: string, extra: object = {}): string => toJson({ look: 'home', code, by: 'user', at: '2026-12-04T00:00:00Z', waivers: [], said: '', ...extra });
const pages = (...passing: string[]) => ({ pages: passing.map((reference) => ({ reference, verdict: 'pass' })) });
const WAIVED = { waivers: [{ what: 'COSM tabs named by the firmware', why: 'the picture names TVF, Cutoff, Resonance' }] };
const WAIVED_MAP = { waivers: { rack: 'the order says 27 units; the table offers 26' } };   // KWB-416: a map of what to why

export function stopRows(hook: string): VerdictRow[] {
  const one = project(hook, [PICTURES[0] ?? ''], [PICTURES[0] ?? '']);
  one.branch('work/no-stop', (k) => ({ [REPORT]: report(k) }));
  one.branch('work/old-stop', (k) => ({ [REPORT]: report(k), [STOP]: stop('0123456789abcdef') }));
  one.branch('work/not-user', (k) => ({ [REPORT]: report(k), [STOP]: stop(k, { by: 'claude' }) }));
  one.branch('work/stopped', (k) => ({ [REPORT]: report(k), [STOP]: stop(k) }));
  one.branch('work/waiver-unseen', (k) => ({ [REPORT]: report(k, WAIVED), [STOP]: stop(k) }));
  one.branch('work/waiver-seen', (k) => ({ [REPORT]: report(k, WAIVED), [STOP]: stop(k, { waivers: ['COSM tabs named by the firmware'] }) }));
  one.branch('work/waiver-map-unseen', (k) => ({ [REPORT]: report(k, WAIVED_MAP), [STOP]: stop(k) }));
  one.branch('work/waiver-map-seen', (k) => ({ [REPORT]: report(k, WAIVED_MAP), [STOP]: stop(k, { waivers: ['rack'] }) }));
  one.done();
  const many = project(hook, PICTURES, PICTURES);
  many.branch('work/one-page', (k) => ({ [REPORT]: report(k, pages(PICTURES[0] ?? '')), [STOP]: stop(k) }));
  many.branch('work/every-page', (k) => ({ [REPORT]: report(k, pages(...PICTURES)), [STOP]: stop(k) }));
  many.done();
  const absent = project(hook, PICTURES, [PICTURES[0] ?? '']);
  absent.branch('work/picture-absent', (k) => ({ [REPORT]: report(k, pages(...PICTURES)), [STOP]: stop(k) }));
  absent.done();
  const call = (tool: string, input: Record<string, unknown>): number | null =>
    runHook(hook, one.dir, { hook_event_name: 'PreToolUse', tool_name: tool, tool_input: input, cwd: one.dir }).status;
  const stopFile = join(one.dir, STOP);
  return [
    ['KWB-394: a proved look with no user\'s stop does not land', one.land('work/no-stop'), 2],
    ['KWB-394: a stop for other code (the user never saw this) does not land', one.land('work/old-stop'), 2],
    ['KWB-394: a stop that is not the user\'s does not land', one.land('work/not-user'), 2],
    ['KWB-394: the user\'s stop for this code lands', one.land('work/stopped'), 0],
    ['KWB-397: a departure from the picture the stop never accepted does not land', one.land('work/waiver-unseen'), 2],
    ['KWB-397: a departure the user accepted in the stop lands', one.land('work/waiver-seen'), 0],
    ['KWB-416: a departure kept as a map of what to why, never accepted, does not land', one.land('work/waiver-map-unseen'), 2],
    ['KWB-416: and the same map, accepted in the stop, lands', one.land('work/waiver-map-seen'), 0],
    ['KWB-396: two pictures, one passing page row, does not land', many.land('work/one-page'), 2],
    ['KWB-396: two pictures, a passing page row each, lands', many.land('work/every-page'), 0],
    ['KWB-396: a picture the look names that is not on this machine does not land', absent.land('work/picture-absent'), 2],
    ['KWB-394: a Write of a stop file is refused', call('Write', { file_path: stopFile, content: stop('x') }), 2],
    ['KWB-394: a shell redirect into a stop file is refused', call('Bash', { command: `echo '{}' > ${STOP}` }), 2],
    ['KWB-394: running the signing tool from a tool call is refused', call('Bash', { command: 'node .claude/tools/look-stop.mjs home' }), 2],
    ['KWB-394: running the signing tool directly is refused', call('Bash', { command: './.claude/tools/look-stop.mjs home' }), 2],
    ['KWB-415: reading the signing tool\'s source with head signs nothing and passes', call('Bash', { command: 'head -30 .claude/tools/look-stop.mjs' }), 0],
    ['KWB-415: grep in it, piped on, passes', call('Bash', { command: 'grep -n waivers .claude/tools/look-stop.mjs | head -5' }), 0],
    ['KWB-415: a read, then the tool run in the same call, is refused', call('Bash', { command: 'cat .claude/tools/look-stop.mjs; node .claude/tools/look-stop.mjs home' }), 2],
    ['KWB-394: a commit message that names the tool signs nothing and passes', call('Bash', { command: 'git commit -m "the user ran look-stop.mjs" -- x' }), 0],
    ['KWB-394: a Write of any other file passes', call('Write', { file_path: join(one.dir, 'src/ui/Card.cpp'), content: 'v9\n' }), 0],
  ];
}
