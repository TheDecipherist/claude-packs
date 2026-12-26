// census-first: an edit-layer prompt is written from the machine's census (KWB-522). The hook's contract (its selftest plants every
// fault and wants it refused for its reason), then the readers, judged directly.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { faultsOf, quotedLabels } from '../../../packs/audio-core/hooks/lib/census-judge.mts';
import { censusOf, pagesOf, sourceFault } from '../../../packs/audio-core/hooks/lib/census-tables.mts';
import { write } from '../../fixtures/installs.mts';
import { test } from '../../kit-cli.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'census-first.mjs',
  dir: () => fixture('audio-core'),
  same: (project) => ({ payload: write(join(project, 'docs/editor/prompts/edit-layer.md'), 'Print "PEG DEPTH".\n'), status: 2 }),
});

const CENSUS = '| Name | Section | Kind | Range | Source | Dimmed when |\n|:--|--|--|--|--|--|\n| **WAVE** | OSC | choice | SAW, SQR | [MAN p.40] | |\n| `LEVEL` | OSC | knob | 0-127 | [DATA p.14] | |\n';
const PAGES = '| Page | Control names |\n|---|---|\n| SOUND | WAVE, LEVEL |\n';

test('census-first: sources are a tag with where to look, and a debt is no source', () => {
  for (const ok of ['[MAN p.40]', '[MAN pp.40-41]', '[DATA p.14]', '[FW 0x1A2B]', '[FW rom 0x0F00] [MAN p.3]', '[SVC p.12]', '[HW 2026-12-20 unit]']) assert.equal(sourceFault(ok), null, ok);
  for (const bad of ['', '-', 'TBD', 'p.40', '[MAN]', '[MAN manual]', '[FW]', '[FW address]', '[ASSUMED]', '[EAR]', '[EMU p.3]']) assert.notEqual(sourceFault(bad), null, bad);
});

test('census-first: the tables are read with extra columns, bold and code marks, and any letter case', () => {
  const rows = censusOf(CENSUS).rows;
  assert.deepEqual(rows.map((r) => [r.name, r.section, r.source]), [['WAVE', 'OSC', '[MAN p.40]'], ['LEVEL', 'OSC', '[DATA p.14]']]);
  assert.equal(pagesOf(PAGES).rows[0]?.entries.join('|'), 'WAVE|LEVEL');
  assert.match(censusOf('| name | source |\n|--|--|\n| A | [MAN p.1] |\n').problem ?? '', /no table with the columns/);
  assert.match(pagesOf('nothing').problem ?? '', /no table with the columns/);
});

test('census-first: notes, comments, headings and sentences are not printed text; quotes of either shape are', () => {
  const text = '# "Heading"\n<!-- "Comment" -->\n> note "Quoted"\nPrint "A" and \u201cB\u201d.\n<!--\n"Spread"\n-->\n"' + 'x'.repeat(61) + '"\n';
  assert.deepEqual(quotedLabels(text), [{ label: 'A', line: 4 }, { label: 'B', line: 4 }]);
});

test('census-first: the faults of a set of files, in the skill\'s order', () => {
  assert.deepEqual(faultsOf(CENSUS, PAGES, 'Print "WAVE", "SAW", "0-127", "by Acme", "VOLUME".\n', []), []);
  assert.match(faultsOf(CENSUS, PAGES, 'Print "PEG DEPTH".\n', []).join('\n'), /PEG DEPTH \(line 1\)/);
  assert.deepEqual(faultsOf(CENSUS, PAGES, 'Print "PEG DEPTH".\n', ['peg  depth']), [], 'a declared exception, any case');
  assert.match(faultsOf(CENSUS, null, null, []).join('\n'), /pages\.md is missing/);
  assert.match(faultsOf(CENSUS, PAGES.replace(', LEVEL', ''), null, []).join('\n'), /on no page \(1\): "OSC > LEVEL"/);
  assert.match(faultsOf(CENSUS, `${PAGES}| MORE | WAVE |\n`, null, []).join('\n'), /more than one page.*SOUND and MORE/);
  assert.match(faultsOf(CENSUS.replace('[DATA p.14]', ''), PAGES, null, []).join('\n'), /no source.*LEVEL/);
});
