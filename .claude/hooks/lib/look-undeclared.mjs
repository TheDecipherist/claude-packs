// Drawing code a landing changes that no look covers: look-gate judges the looks a project declares, so a project whose pages declare
// none was never asked to compare one with its picture. The landing is told, never refused: whether a page has a picture is the user's to say.
// Native code is where a page is drawn by hand; a web page's files count once the project declares a look.
import { matchesAny } from './glob.mjs';
import { conceptGlobs, uiGlobs } from './layout.mjs';
const NATIVE = /\.(?:cpp|cc|cxx|h|hpp|hh|mm|m)$/i;
const TEST = /(?:^|\/)tests?\//i;
/** The concepts the page-drawing rules load on: base's own, and the one the C++ and audio packs add. */
const DRAWN = ['drawn-ui', 'native-ui'];
const SHOWN = 5;
/** The changed files that draw the interface and belong to no look. */
export function undeclaredDrawing(layout, changed) {
    const looks = layout.looks ?? [];
    const drawn = [...DRAWN.flatMap((c) => conceptGlobs(layout, c) ?? []), ...uiGlobs(layout)];
    const covered = looks.flatMap((l) => l.code ?? []);
    return changed.filter((f) => (looks.length > 0 || NATIVE.test(f)) && !TEST.test(f) && matchesAny(f, drawn) && !matchesAny(f, covered));
}
/** What the landing is told of them, or '' when there are none. */
export function undeclaredNotice(files) {
    if (files.length === 0)
        return '';
    const more = files.length > SHOWN ? ` and ${files.length - SHOWN} more` : '';
    return `look-gate: this branch changes ${files.length} file(s) that draw the interface and that no look covers: ${files.slice(0, SHOWN).join(', ')}${more}. ` +
        'Nothing compares them with a picture. If the page has a reference picture, declare it in .claude/layout.json "looks" ' +
        '(name, reference, code) and gate it with the analyse-reference-look skill; if it has none, say so to the user.';
}
