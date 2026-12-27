// The mock-up studio's prompt checks (KWB-525): the kit's built-in checks, made from the CS6x rounds of 2026-12-26 (the project's
// tools/check_edit_layer.py) and write-an-image-prompt's rules, or the project's own checker when layout.json "mockup" names one.
//   colours          the main prompt names a measured colour (a #RRGGBB value), never "the same colours"
//   invented-label   every printed word is a census name, label, section, setting or start value of the page, a header row, a tab,
//                    a house label, the synth's name, "by <maker>", a value, or a declared exception
//   full-name        a control whose label is shorter prints its label, never its full census name
//   label-length     a printed census label fits its line (layout "mockup": { "maxLabel" }, 14 by default)
//   repeated-label   a label printed twice in one section makes the model add a row
//   uncounted-row    a block of knobs in rows states its count in capitals
//   value-box        every value box states the value it shows
//   gloss            no parenthesis in a description: the model prints it
//   arrows, negation no arrows, pointers or callouts, and no capitalised NO or NEVER, outside the hard rules
//   dash             no en or em dash
//   missing-control, section-missing   every control and section the census puts on the page is in its prompt
//   edit-scope       an edit-a-picture prompt names ONE section of the page and keeps the rest pixel for pixel
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HOUSE_LABELS, declaredExempt, quotedLabels } from '../../hooks/lib/census-judge.mts';
import type { Control, Model, PageModel } from './mockup-model.mts';
import { norm } from './mockup-model.mts';
import { settingsOf } from './mockup-prompts.mts';
import type { Piece } from './mockup-prompts.mts';

export interface Fault { check: string; text: string }
export interface CheckInput { pieces: Piece[]; page: PageModel; model: Model; exempt: readonly string[]; maxLabel: number; edit?: boolean; synth?: string }

const VALUE = /^[-+]?\d[\d.,:/\s]*\s*(?:%|db|hz|khz|ms|s|bpm|ct|st|oct)?$|^[A-G]#?-?\d$|^[<>]$/i;
const COUNTS = 'ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE|THIRTEEN|FOURTEEN|FIFTEEN|SIXTEEN|SEVENTEEN|EIGHTEEN|NINETEEN|TWENTY';
const unquoted = (t: string): string => t.replace(/"[^"\n]*"/g, '""');
const rowsOf = (page: PageModel): Control[] => page.sections.flatMap((s) => s.controls);

/** What the page may print: every word a census row on it, the header and the page names give, with the declared exceptions. */
function printable(input: CheckInput, text: string): Set<string> {
  const ok = new Set<string>([...HOUSE_LABELS, ...input.exempt, ...declaredExempt(text), input.synth ?? ''].filter(Boolean).map(norm));
  for (const p of input.model.pages) { ok.add(norm(p.name)); ok.add(norm(p.tab)); ok.add(norm(p.tab.replace(/\s*\(.*\)$/, ''))); }
  for (const c of [...rowsOf(input.page), ...input.model.header]) {
    for (const w of [c.name, c.label, c.section, c.start ?? '', ...settingsOf(c.range), ...c.range.split(/[,;|]/)]) {
      if (!w.trim()) continue;
      ok.add(norm(w.replace(/\(.*?\)/g, '')));
      for (const half of w.split('/')) if (half.trim()) ok.add(norm(half));
    }
  }
  return ok;
}

const describing = (p: Piece): boolean => p.part === 'tabs' || p.part === 'main' || p.part === 'footer' || p.part === 'edit' || p.part === 'header';
/** The text of a piece the model reads as description: an edit prompt's own hard-rules line is left out, as the rules part is. */
const prose = (p: Piece): string => (p.part === 'edit' ? p.text.split('\n').filter((l) => !/^hard rules/i.test(l)).join('\n') : p.text);

/** Every fault of a page's prompt, in the order of the checks above. */
export function builtinChecks(input: CheckInput): Fault[] {
  const faults: Fault[] = [];
  const add = (check: string, text: string): void => { faults.push({ check, text }); };
  const all = input.pieces.map((p) => p.text).join('\n\n');
  const style = input.pieces.find((p) => p.part === 'style');
  if (style && !/#[0-9a-f]{6}\b/i.test(style.text)) add('colours', 'the main prompt names no measured colour: sample the reference by script and write each colour as a #RRGGBB value');
  const ok = printable(input, all);
  const invented = [...new Set(quotedLabels(all).map((q) => q.label).filter((l) => !ok.has(norm(l)) && !/^by\s+\S/i.test(l) && !VALUE.test(l)))];
  if (invented.length) add('invented-label', `printed words that are no census row, section, setting, tab or declared exception: ${invented.map((l) => `"${l}"`).join(', ')}`);
  const quoted = new Set(quotedLabels(all).map((q) => norm(q.label)));
  const sections = new Set(input.page.sections.map((s) => norm(s.name)));
  for (const c of rowsOf(input.page)) {
    if (c.label !== c.name && c.name.length > input.maxLabel && quoted.has(norm(c.name)) && !sections.has(norm(c.name))) add('full-name', `"${c.name}" is printed whole: print its label "${c.label}"`);
    if (c.label.length > input.maxLabel && quoted.has(norm(c.label))) add('label-length', `the label "${c.label}" is longer than ${input.maxLabel} characters: shorten it in the census`);
  }
  for (const p of input.pieces.filter(describing)) {
    const text = prose(p);
    for (const para of text.split('\n').filter((l) => l.trim().startsWith('- '))) {
      const words = [...para.matchAll(/"([^"\n]+)"/g)].map((m) => m[1] ?? '');
      const settings = new Set(rowsOf(input.page).flatMap((c) => settingsOf(c.range)).map(norm));
      const twice = [...new Set(words.filter((w, i) => words.indexOf(w) !== i && !settings.has(norm(w)) && !VALUE.test(w)))];
      if (twice.length) add('repeated-label', `a label printed twice in one section (the model adds a row for it): ${twice.map((w) => `"${w}"`).join(', ')} in ${para.slice(0, 50)}`);
      const bare = unquoted(para);
      if (/\brows?\b/.test(bare) && /knob/.test(para) && !new RegExp(`\\b(?:${COUNTS})\\b[^."]*?\\b(?:knobs?|controls?)\\b`).test(bare)) add('uncounted-row', `a block of knobs in rows with no count in capitals: ${para.slice(0, 60)}`);
    }
    for (const clause of text.split(/[.;\n]/)) if (/value box/.test(clause) && !/showing/.test(clause)) add('value-box', `a value box with no value it shows: ${clause.trim().slice(0, 70)}`);
    if (p.part !== 'header') for (const line of text.split('\n')) if (/\((?!#[0-9a-f]{6}\))/i.test(unquoted(line))) add('gloss', `a parenthesis in a description (the model prints it): ${line.trim().slice(0, 60)}`);
    const bare = unquoted(text);
    const arrow = /\barrows?\b|\bpointing\b|pointer lines?|\bcallouts?\b/i.exec(bare);
    if (arrow) add('arrows', `"${arrow[0]}" asked for outside the hard rules: the page is a product, not a diagram`);
    const no = /\b(NO|NEVER)\b/.exec(bare);
    if (no) add('negation', `a capitalised ${no[0]} outside the hard rules is printed near its label: say what the control is, and put what must not appear in the hard rules`);
  }
  if (/[\u2013\u2014]/.test(all)) add('dash', 'an en or em dash: write a comma or a colon');
  if (input.edit) {
    const text = input.pieces.map((p) => p.text).join('\n');
    const scope = /Change ONLY the section headed "([^"]+)"/.exec(text);
    const sections = new Set([...input.page.sections.map((s) => s.name), ...input.model.header.map((c) => c.section), 'THE TOP BAR', 'THE PAGE TABS'].map(norm));
    if (!scope || !sections.has(norm(scope[1] ?? ''))) add('edit-scope', 'an edit-a-picture prompt names ONE section of this page: Change ONLY the section headed "<section>"');
    if (!/pixel for pixel/.test(text)) add('edit-scope', 'an edit-a-picture prompt keeps everything else pixel for pixel');
    return faults;
  }
  for (const c of rowsOf(input.page)) {
    if (/handle|by type|envelope point|point on/i.test(c.kind)) continue;
    if (!quoted.has(norm(c.label)) && !quoted.has(norm(c.name))) add('missing-control', `${c.section} > ${c.name}: its label "${c.label}" is not in the prompt`);
  }
  for (const s of input.page.sections) if (!quoted.has(norm(s.name))) add('section-missing', `the section "${s.name}" has no heading in the prompt`);
  return faults;
}

/** The project's own checker (layout.json "mockup": { "check": "<command>" }), given the prompt in $MOCKUP_PROMPT_FILE and the page in
 *  $MOCKUP_PAGE: exit 0 passes, any other exit is a fault a line of its output. Run from the project's root, with a deadline. */
export function projectChecks(root: string, command: string, page: string, prompt: string): Fault[] {
  const file = join(mkdtempSync(join(tmpdir(), 'mockup-check-')), 'prompt.md');
  writeFileSync(file, prompt);
  const r = spawnSync('sh', ['-c', command], { cwd: root, encoding: 'utf8', timeout: 30_000, env: { ...process.env, MOCKUP_PROMPT_FILE: file, MOCKUP_PAGE: page } });
  if (r.status === 0) return [];
  const lines = `${r.stdout ?? ''}${r.stderr ?? ''}`.split('\n').map((l) => l.trim()).filter(Boolean);
  return (lines.length ? lines : [`the project's checker ended with ${r.status ?? r.signal ?? 'no status'}`]).map((text) => ({ check: 'project', text }));
}
