// Drawing code a landing changes that no look covers: look-gate judges the looks a project declares, so a plugin whose panels declare
// none was never asked to compare one with its picture. The landing is told, never refused: whether a page has a picture is the user's to say.
// Native code is where a panel is drawn by hand; a web page's files count once the project declares a look.
import { matchesAny } from './glob.mts';
import { conceptGlobs, uiGlobs } from './layout.mts';
import type { Layout } from './types.d.mts';

const NATIVE = /\.(?:cpp|cc|cxx|h|hpp|hh|mm|m)$/i;
const TEST = /(?:^|\/)tests?\//i;
const SHOWN = 5;

/** The changed files that draw the interface and belong to no look. */
export function undeclaredDrawing(layout: Layout, changed: readonly string[]): string[] {
  const looks = layout.looks ?? [];
  const drawn = [...(conceptGlobs(layout, 'drawn-ui') ?? []), ...uiGlobs(layout)];
  const covered = looks.flatMap((l) => l.code ?? []);
  return changed.filter((f) => (looks.length > 0 || NATIVE.test(f)) && !TEST.test(f) && matchesAny(f, drawn) && !matchesAny(f, covered));
}

/** What the landing is told of them, or '' when there are none. */
export function undeclaredNotice(files: readonly string[]): string {
  if (files.length === 0) return '';
  const more = files.length > SHOWN ? ` and ${files.length - SHOWN} more` : '';
  return `look-gate: this branch changes ${files.length} file(s) that draw the interface and that no look covers: ${files.slice(0, SHOWN).join(', ')}${more}. ` +
    'Nothing compares them with a picture. If the page has a reference picture, declare it in .claude/layout.json "looks" ' +
    '(name, reference, code) and gate it with the analyse-reference-look skill; if it has none, say so to the user.';
}
