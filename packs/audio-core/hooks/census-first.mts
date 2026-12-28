// census-first: an edit-layer image prompt is written from the machine's census, never from memory (KWB-522).
//   PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): a write to docs/editor/prompts/**/*.md (any route, lib/writes.mts) is
//   refused unless, in the file's own checkout:
//     1. docs/editor/census.md exists and is a table | name | section | kind | range | source |;
//     2. every census row names a source: a manual or service-manual page ([MAN p.40]), a firmware address ([FW 0x1A2B]) or one
//        of every-law-has-a-source's other tags with where to look;
//     3. every label the prompt prints in double quotes is a census name, a section, a value of a range, a page name, a house
//        label (VOLUME, OCTAVE, FAV, SAVE, EDIT, PANEL, SETTINGS, "by <maker>") or a declared exception: layout.json
//        "census": { "exempt": [...] }, or a `<!-- census-exempt: "NAME", "display text" -->` comment in the prompt;
//     4. docs/editor/pages.md (| page | controls |) puts every census row on exactly one page.
//   layout.json "census": { "file", "pages", "prompts" } name other places. The refusal names what is wrong, with the skill's step.
//   --selftest: proves it. A judge: it writes no file. The census and pages a call writes itself count as written.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readText } from './lib/files.mts';
import { matchesAny } from './lib/glob.mts';
import { isMain, runAsHook } from './lib/hook-log.mts';
import { faultsOf } from './lib/census-judge.mts';
import { readLayout } from './lib/layout.mts';
import { makerGuardOf } from './lib/maker-names.mts';
import type { MakerGuard } from './lib/maker-names.mts';
import { checkoutRoot, claudeRoot, insideProject, relInCheckout } from './lib/project.mts';
import type { WorktreeCase } from './lib/selftest.mts';
import type { Hook, HookContext, HookEvent, Layout } from './lib/types.d.mts';
import { pass, refuse } from './lib/verdict.mts';
import { writesOf } from './lib/writes.mts';

const DEFAULTS = { file: 'docs/editor/census.md', pages: 'docs/editor/pages.md', prompts: 'docs/editor/prompts/**/*.md' };

interface Places { file: string; pages: string; prompts: string[]; exempt: string[]; makers: MakerGuard }

// layout.json "census": where the files are, and the labels a prompt may print that no census row holds
function placesOf(layout: Layout): Places {
  const own = layout['census'];
  const o = own !== null && typeof own === 'object' ? own as Record<string, unknown> : {};
  const text = (v: unknown, d: string): string => (typeof v === 'string' && v ? v : d);
  const list = (v: unknown): string[] => [v].flat().filter((x): x is string => typeof x === 'string' && x !== '');
  return { file: text(o['file'], DEFAULTS.file), pages: text(o['pages'], DEFAULTS.pages), prompts: list(o['prompts'] ?? DEFAULTS.prompts), exempt: list(o['exempt']),
    makers: makerGuardOf(layout['guards']) };
}

/** The faults of one prompt write, or none: the census and pages read from the prompt's checkout, as the same call leaves them. */
function faultsOfWrite(root: string, places: Places, prompt: string | null, wrote: ReadonlyMap<string, string | null>): string[] {
  const read = (rel: string): string | null => (wrote.has(join(root, rel)) ? wrote.get(join(root, rel)) ?? null : readText(join(root, rel)));
  const census = read(places.file);
  if (census === null) return [`${places.file} does not exist: count every control of the machine from its manual first (design-the-edit-layer step 1), one row a control`];
  return faultsOf(census, read(places.pages), prompt, places.exempt, places.makers);
}

function judge(event: HookEvent, ctx: HookContext): { rel: string; faults: string[]; places: Places }[] {
  const writes = writesOf(event, event.cwd ?? ctx.projectDir, ctx.env);
  const wrote = new Map(writes.map((w) => [w.path, w.op === 'delete' ? null : w.after] as const));
  const out: { rel: string; faults: string[]; places: Places }[] = [];
  const done = new Set<string>();
  for (const w of writes) {
    if (w.op === 'delete' || !insideProject(ctx.projectDir, w.path, ctx.cwd)) continue;
    const places = placesOf(readLayout(claudeRoot(ctx.projectDir, w.path, ctx.cwd)));
    const rel = relInCheckout(ctx.projectDir, w.path, ctx.cwd);
    if (!matchesAny(rel, places.prompts) || done.has(w.path)) continue;
    done.add(w.path);
    const root = checkoutRoot(ctx.projectDir, w.path, ctx.cwd);
    const faults = faultsOfWrite(root, places, w.after, wrote);
    if (faults.length) out.push({ rel, faults, places });
  }
  return out;
}

export const hook: Hook = (event, ctx) => {
  const bad = judge(event, ctx);
  const first = bad[0];
  if (!first) return pass;
  const lines = bad.flatMap((b) => [`  ${b.rel}:`, ...b.faults.map((f) => `    - ${f}`)]);
  return refuse(
    `BLOCKED by census-first: an edit-layer prompt is written from the census, not from memory.\n${lines.join('\n')}\n`
    + `Fix, in the order of the design-the-edit-layer skill: step 1 the census (${first.places.file}: | name | section | kind | range | source |, every control the manual prints, `
    + 'each with its page or address), step 3 the pages (' + `${first.places.pages}: | page | controls |, every row on exactly one page), then the prompt, `
    + 'whose every double-quoted label is a census name (a house label or a declared exception: `<!-- census-exempt: "NAME" -->`). Rule census-before-the-prompt.\n',
  );
};

/** A prompt is judged by its own checkout: main has no census and refuses it; the worktree's census lets the same prompt through. */
const CENSUS = '| name | section | kind | range | source |\n|---|---|---|---|---|\n| WAVE | OSC | choice | SAW, SQR | [MAN p.40] |\n';
const PAGES = '| page | controls |\n|---|---|\n| SOUND | WAVE |\n';
export const worktreeCase: WorktreeCase = {
  files: { '{wt}/docs/editor/census.md': CENSUS, '{wt}/docs/editor/pages.md': PAGES },
  steps: [
    { label: 'the worktree holds a census: a prompt of its labels passes', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/docs/editor/prompts/sound.md', content: 'Print "WAVE" and "SOUND".\n' } }, want: 0 },
    { label: 'the worktree: an invented label is refused', event: { tool_name: 'Write', tool_input: { file_path: '{wt}/docs/editor/prompts/sound.md', content: 'Print "PEG DEPTH".\n' } }, want: 2 },
    { label: 'main has no census: the same prompt is refused there', event: { tool_name: 'Write', tool_input: { file_path: '{here}/docs/editor/prompts/sound.md', content: 'Print "WAVE" and "SOUND".\n' } }, want: 2 },
  ],
};

// its selftest module loads only under --selftest, never on a real call
export async function selftest(): Promise<number> {
  return (await import('./lib/census-first-selftest.mts')).selftest(fileURLToPath(import.meta.url));
}

if (isMain(import.meta.url)) await runAsHook(import.meta.url, 'census-first', hook, selftest);
