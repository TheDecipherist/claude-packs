// speed-plan-first's selftest, kept apart so the hook stays small (KWB-560): a project with a correct plan and engine folders, and
// each fault planted on its own: no plan, no table of the four columns, an empty table, a row with no fate from the list, a row with
// no why, a part twice. Each must be refused FOR ITS REASON (the refusal names it); the correct plan, a file outside the engine
// folders, a layout with no engine folder, a plan written in the same call and the layout's own plan file pass.
import { join } from 'node:path';
import { bashOf, editOf, runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './selftest.mts';
import { PLAN_HEADER } from './speed-plan-judge.mts';
import type { VerdictRow } from './types.d.mts';

const LAYOUT = { folders: { audio: { path: 'src/audio' }, dsp: { path: 'src/dsp' }, docs: { path: 'docs' } }, concepts: {} };
const HEAD = `${PLAN_HEADER}\n|---|---|---|---|\n`;
const PLAN = `${HEAD}| headphone output | stereo jack, the main mix | not built | the host's output is the headphones |\n`
  + '| ribbon | sensor strip, routed by patches | value only: MIDI CC 16 | patches route it; the sensor goes |\n'
  + '| scene previews | two engines for the MORPH screen | on demand | only while shown and sounding |\n'
  + '| backup battery | CR2032 | stub | the firmware asks for it at boot |\n| output stage | DAC filters, coupling | built | it is the sound |\n';
const SOURCE = 'src/audio/Voice.cpp';
type Files = Record<string, string | null>;

const fixture = (over: Files = {}, layout: Record<string, unknown> = LAYOUT): string => {
  const files: Record<string, string> = { 'docs/speed-plan.md': PLAN, [SOURCE]: '// voice\n' };
  for (const [rel, text] of Object.entries(over)) { if (text === null) delete files[rel]; else files[rel] = text; }
  return scratchProject(files, layout);
};

export function selftest(hook: string): number {
  const judged = (dir: string, payload: unknown, ...names: string[]): number | null => {
    const r = runHook(hook, dir, payload);
    return r.status === 2 && !names.every((n) => r.stderr.includes(n)) ? 99 : r.status;
  };
  const source = (plan: string | null, ...names: string[]): number | null => {
    const dir = fixture({ 'docs/speed-plan.md': plan });
    return judged(dir, writeOf(join(dir, SOURCE), '// voice, changed\n'), ...names);
  };
  const good = fixture();
  const before = snapshot(good);
  const shell = fixture({ 'docs/speed-plan.md': null });
  const own = fixture({ 'docs/speed-plan.md': null, 'docs/plans/speed.md': PLAN }, { ...LAYOUT, speedPlan: { file: 'docs/plans/speed.md' } });
  const noEngine = fixture({ 'docs/speed-plan.md': null }, { folders: { docs: { path: 'docs' } }, concepts: {} });
  const heredoc = (rel: string, text: string): string => `cat > ${rel} <<'EOF'\n${text}EOF\n`;
  const rows: VerdictRow[] = [
    ['the correct plan lets engine source through (green)', judged(good, writeOf(join(good, SOURCE), '// voice, changed\n')), 0],
    ['no plan: refused, naming the file', source(null, 'docs/speed-plan.md does not exist'), 2],
    ['a plan with no table of the four columns: refused', source('Headphones: not built.\n', 'no table with the columns'), 2],
    ['a table with no rows: refused', source(HEAD, 'has no rows'), 2],
    ['a row with no fate from the list: refused, naming the row', source(PLAN.replace('| not built |', '| maybe |'), 'headphone output', 'is no fate'), 2],
    ['a row with no why: refused, naming the row', source(PLAN.replace("| the host's output is the headphones |", '| TBD |'), 'headphone output', 'no why'), 2],
    ['a part listed twice: refused, naming both lines', source(`${PLAN}| Ribbon | again | built | a second row |\n`, 'listed twice'), 2],
    ['an Edit of engine source is judged as a write', judged(shell, editOf(join(shell, SOURCE), 'voice', 'voices'), 'does not exist'), 2],
    ['a Bash write into the dsp folder is judged', judged(shell, bashOf(heredoc('src/dsp/Filter.cpp', '// filter\n'), shell), 'does not exist'), 2],
    ['a file outside the engine folders is not judged', judged(shell, writeOf(join(shell, 'docs/notes.md'), 'notes\n')), 0],
    ['a layout with no engine folder judges nothing', judged(noEngine, writeOf(join(noEngine, SOURCE))), 0],
    ['the plan and the source written in one call pass', judged(shell, bashOf(heredoc('docs/speed-plan.md', PLAN) + heredoc(SOURCE, '// voice\n'), shell)), 0],
    ['the layout\'s own plan file is the one read', judged(own, writeOf(join(own, SOURCE), '// voice, changed\n')), 0],
  ];
  rows.push(['a judge writes no file (the write trap)', writtenSince(good, before).join(','), '']);
  return verdicts('speed-plan-first', rows);
}
