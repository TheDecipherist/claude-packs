// census-first's selftest, kept apart so the hook stays small (KWB-522): a project fixture with a correct census, pages and prompt,
// and each fault planted on its own: no census, a row with no source, a source with no page, an invented label, a row on no page,
// a row on two pages, no pages file, a page entry that is no row, a name two sections share written plain, a census with no table.
// Each must be refused FOR ITS REASON (the refusal names it); the correct fixture and every route to it passes.
import { join } from 'node:path';
import { bashOf, editOf, runHook, scratchProject, snapshot, verdicts, writeOf, writtenSince } from './selftest.mts';
import type { VerdictRow } from './types.d.mts';

const LAYOUT = { folders: { docs: { path: 'docs' } }, concepts: {} };
const HEAD = '| name | section | kind | range | source |\n|---|---|---|---|---|\n';
const CENSUS = `${HEAD}| WAVE | OSC 1 | choice | SAW, SQR, TRI | [MAN p.40] |\n| LEVEL | OSC 1 | knob | 0-127 | [MAN p.40] |\n`
  + '| LEVEL | OSC 2 | knob | 0-127 | [DATA p.14] |\n| CUTOFF | FILTER | knob | 0-127 | [FW 0x1A2B] |\n';
const PAGES = '| page | controls |\n|---|---|\n| SOUND | OSC 1 > WAVE; OSC 1 > LEVEL; OSC 2 > LEVEL |\n| FILTER | CUTOFF |\n';
const PROMPT = '<!-- audience: outside -->\n<!-- census-exempt: "ACME SYNTH" -->\n'
  + 'Text in double quotes is printed exactly as written, and no other text appears anywhere.\n'
  + 'Top bar: "ACME SYNTH", "by Acme", "VOLUME", tabs "SOUND" and "FILTER".\n'
  + 'Section "OSC 1": "WAVE" with "SAW", "SQR"; "LEVEL". Section "OSC 2": "LEVEL". Section "FILTER": "CUTOFF" shows "64".\n'
  + '> the user said "PEG DEPTH" looked good (a note, never printed)\n';
const FILE = 'docs/editor/prompts/sound.md';
const withCutoff = (source: string): string => CENSUS.replace('[FW 0x1A2B]', source);

type Files = Record<string, string | null>;
const fixture = (over: Files = {}, layout: Record<string, unknown> = {}): string => {
  const files: Record<string, string> = { 'docs/editor/census.md': CENSUS, 'docs/editor/pages.md': PAGES, [FILE]: PROMPT };
  for (const [rel, text] of Object.entries(over)) { if (text === null) delete files[rel]; else files[rel] = text; }
  return scratchProject(files, { ...LAYOUT, ...layout });
};

export function selftest(hook: string): number {
  // The verdict of a payload, which is the exit code only when a refusal names every reason wanted (99: refused for another reason).
  const judged = (dir: string, payload: unknown, ...names: string[]): number | null => {
    const r = runHook(hook, dir, payload);
    return r.status === 2 && !names.every((n) => r.stderr.includes(n)) ? 99 : r.status;
  };
  const prompt = (text: string, over: Files = {}, ...names: string[]): number | null => {
    const dir = fixture(over);
    return judged(dir, writeOf(join(dir, FILE), text), ...names);
  };
  const census = (text: string | null, ...names: string[]): number | null => prompt(PROMPT, { 'docs/editor/census.md': text }, ...names);
  const pages = (text: string | null, ...names: string[]): number | null => prompt(PROMPT, { 'docs/editor/pages.md': text }, ...names);

  const edited = fixture();
  const exempted = fixture({}, { census: { exempt: ['PEG DEPTH'] } });
  const shell = fixture({ 'docs/editor/census.md': null, 'docs/editor/pages.md': null });
  const before = snapshot(edited);
  const heredoc = (name: string, text: string): string => `cat > docs/editor/${name} <<'EOF'\n${text}EOF\n`;
  const rows: VerdictRow[] = [
    ['the correct census, pages and prompt pass (green)', prompt(PROMPT), 0],
    ['no census: refused, naming the file and step 1', prompt(PROMPT, { 'docs/editor/census.md': null }, 'docs/editor/census.md does not exist', 'step 1'), 2],
    ['a census row with no source: refused, naming the row', census(withCutoff(''), 'CUTOFF', 'no source'), 2],
    ['a source that is only a guess ([ASSUMED]): refused', census(withCutoff('[ASSUMED]'), 'CUTOFF', 'is no source tag'), 2],
    ['a [MAN] source with no page: refused', census(withCutoff('[MAN]'), 'CUTOFF', 'names no page or address'), 2],
    ['an [FW] source with no address: refused', census(withCutoff('[FW]'), 'CUTOFF', 'names no page or address'), 2],
    ['a census that is no table of the five columns: refused', census('WAVE, LEVEL, CUTOFF\n', 'no table with the columns'), 2],
    ['a control listed twice in one section: refused', census(`${CENSUS}| CUTOFF | FILTER | knob | 0-127 | [MAN p.41] |\n`, 'listed twice', 'FILTER > CUTOFF'), 2],
    ['an invented label ("PEG DEPTH"): refused, naming it and its line', prompt(PROMPT.replace('"CUTOFF"', '"PEG DEPTH"'), {}, 'PEG DEPTH (line 5)'), 2],
    ['a label of another case and spacing is the census row: passes', prompt(PROMPT.replace('"CUTOFF"', '"cutoff"').replace('"OSC 2"', '"Osc  2"')), 0],
    ['a control by its page heading alone ("PAN"): refused', prompt(PROMPT.replace('"LEVEL". Section "OSC 2"', '"LEVEL", "PAN". Section "OSC 2"'), {}, 'PAN'), 2],
    ['a census row on no page: refused, naming it', pages(PAGES.replace('| FILTER | CUTOFF |\n', ''), 'on no page', 'FILTER > CUTOFF'), 2],
    ['a census row on two pages: refused, naming both', pages(`${PAGES}| EXTRA | CUTOFF |\n`, 'more than one page', 'FILTER and EXTRA'), 2],
    ['no pages file: refused', pages(null, 'pages.md is missing'), 2],
    ['a page entry that is no census row: refused', pages(`${PAGES}| EXTRA | RESONANCE |\n`, 'no census row', 'RESONANCE'), 2],
    ['a name two sections share, written plain: refused', pages(PAGES.replace('OSC 2 > LEVEL', 'LEVEL'), 'two sections share', 'LEVEL'), 2],
    ['a prompt naming a hardware maker in a description: refused, naming it', prompt(PROMPT.replace('Top bar:', 'A Yamaha-style panel. Top bar:'), {}, 'names a maker', 'Yamaha'), 2],
    ['a maker named only in a note line or a comment passes', prompt(`${PROMPT}> the user asked for no Korg logo\n<!-- not Roland -->\n`), 0],
    ['a declared exception in the layout passes', judged(exempted, writeOf(join(exempted, FILE), PROMPT.replace('"CUTOFF"', '"PEG DEPTH"'))), 0],
    ['a Bash heredoc of an invented label is refused as well', judged(edited, bashOf(heredoc('prompts/sound.md', PROMPT.replace('"CUTOFF"', '"PEG DEPTH"')), edited), 'PEG DEPTH'), 2],
    ['an Edit that brings in an invented label is refused', judged(edited, editOf(join(edited, FILE), '"CUTOFF"', '"PEG DEPTH"'), 'PEG DEPTH'), 2],
    ['an Edit within the census passes', judged(edited, editOf(join(edited, FILE), '"64"', '"127"')), 0],
    ['a file that is no edit-layer prompt is not judged', judged(edited, writeOf(join(edited, 'docs/editor/notes.md'), 'a "PEG DEPTH" idea\n')), 0],
    ['a call that writes the census, the pages and the prompt together passes', judged(shell, bashOf(heredoc('census.md', CENSUS) + heredoc('pages.md', PAGES) + heredoc('prompts/sound.md', PROMPT), shell)), 0],
    ['a prompt written with a census but no pages in the same call: refused', judged(shell, bashOf(heredoc('census.md', CENSUS) + heredoc('prompts/sound.md', PROMPT), shell), 'pages.md'), 2],
  ];
  rows.push(['a judge writes no file (the write trap)', writtenSince(edited, before).join(','), '']);
  return verdicts('census-first', rows);
}
