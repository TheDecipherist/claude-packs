// lib/exclusions-law.mts: a rebuild's order says before the run what the machine has that the plug-in never builds (KWB-551).
// Each case is one way it goes wrong: no section, a row with no fate, a row with no why; and the rebuild template itself passes once
// its placeholders are filled.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, readText, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { toJson } from '../../../packs/base/hooks/lib/json.mts';
import { checkWorkorder } from '../../../lib/workorder-check.mts';
import { EXCLUSIONS_HEAD, exclusionsOf, exclusionsOrderRefusals } from '../../../lib/exclusions-law.mts';

const ORDER = (body: string): string => `# Work order: x\n\n\`\`\`claude-packs\npacks: base\n\`\`\`\n\n${body}`;
const TABLE = '| part | on the machine | in the plug-in | why |\n|---|---|---|---|\n'
  + '| headphone output | stereo jack | not built | the host\'s output is the headphones |\n| ribbon | strip | value only: CC 16 | patches route it |\n';
const SECTION = `${EXCLUSIONS_HEAD} What the plug-in never builds:\n\n${TABLE}\n**The foundation.** The house's code.\n`;

function project(kind: string | null, body: string, packs: string[] = ['base', 'reverse-engineering']): string {
  const dir = scratchDir('exclusions-law-');
  const guards = kind === null ? {} : { instrument: { kind } };
  put(join(dir, '.claude/layout.json'), toJson({ folders: { audio: { path: 'src/audio' } }, guards }));
  put(join(dir, '.claude/claude-packs.lock.json'), toJson({ kit: '1', packs, files: {} }));
  put(join(dir, 'docs/workorders/x/workorder.md'), ORDER(body));
  return dir;
}
const refusals = async (dir: string): Promise<string[]> =>
  (await checkWorkorder(dir, 'x', { withDoctor: false })).refusals.filter((r) => /exclusions/.test(r));

test('the section is read up to the next bold paragraph head, not past it', () => {
  const s = exclusionsOf(ORDER(SECTION)) ?? '';
  assert.match(s, /headphone output/);
  assert.doesNotMatch(s, /The foundation/);
  assert.equal(exclusionsOf(ORDER('nothing here\n')), null);
});

test('a rebuild order with no exclusions section is refused; one with a sound table is not', async () => {
  assert.ok((await refusals(project('reproduction', '## W1. a\n\n**Done when:** 2 pass.\n'))).some((r) => /no exclusions section/.test(r)));
  assert.deepEqual(await refusals(project('reproduction', SECTION)), []);
});

test('each faulty row is refused by name: no fate from the list, no why', async () => {
  const noFate = await refusals(project('reproduction', SECTION.replace('| not built |', '| later |')));
  assert.ok(noFate.some((r) => /headphone output .*"later" is no fate/.test(r)), noFate.join('\n'));
  const noWhy = await refusals(project('reproduction', SECTION.replace('| patches route it |', '| TBD |')));
  assert.ok(noWhy.some((r) => /ribbon .*no why/.test(r)), noWhy.join('\n'));
});

test('an original instrument with no reverse-engineering pack owes no exclusions', () => {
  assert.deepEqual(exclusionsOrderRefusals(project('original', '## W1. a\n', ['base']), ORDER('## W1. a\n')), []);
});

test('the rebuild template\'s own exclusions table passes once its placeholders are filled', () => {
  const template = readText(join(import.meta.dirname, '../../../prompts/workorder/templates/rebuild.md')) ?? '';
  let n = 0;
  const filled = template.replace(/<[^<>\n]*>/g, () => `built filler ${(n += 1)}`);
  assert.ok(filled.includes(EXCLUSIONS_HEAD));
  assert.deepEqual(exclusionsOrderRefusals(project('reproduction', ''), filled), []);
});
