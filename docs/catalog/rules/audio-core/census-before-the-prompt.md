<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# An edit-layer prompt prints only census text: sourced rows, every label a row, every row on one page

`census-before-the-prompt`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/census-before-the-prompt.md)

An edit-layer prompt written from the manual's page headings held about twenty of well over a hundred controls, no page tabs, and labels the manual does not print (KWB-522). The skill `design-the-edit-layer` asked for the census first; nothing enforced it.

Always do:
- Write `docs/editor/census.md` before any prompt: a table `| name | section | kind | range | source |` (with the `zero` and `shown as` columns of `design-the-edit-layer`), one row for each control the manual prints, each with its source: a page (`[MAN p.40]`, `[DATA p.14]`, `[SVC p.12]`), a firmware address (`[FW 0x1A2B]`), or another tag of `every-law-has-a-source` with where to look. A row is the manual's own name, spelled as the manual spells it.
- Write `docs/editor/pages.md` next: a table `| page | controls |`, every census row on exactly one page. Where two sections share a name, write the entry as `Section > Name`.
- Print only census text in a prompt (`docs/editor/prompts/*.md`): every double-quoted label is a census name, a section, a value of a row's range, a page name, a house label (`VOLUME`, `OCTAVE`, `FAV`, `SAVE`, `EDIT`, `PANEL`, `SETTINGS`, `"by <maker>"`) or a declared exception: `<!-- census-exempt: "PRODUCT NAME", "display text" -->` in the prompt, or `census.exempt` in `layout.json`.
- Put notes and the user's words in blockquote lines (`>`): the hook does not read them as printed text.

Never do:
- Write a prompt from the manual's headings, from memory, or from a count of "the main controls".
- Rename a control, or add one the manual lacks, to fit a picture: the census's spelling wins, and a changed name is a census change first, with its source.
- Mark a row `[ASSUMED]`, `[EAR]` or with no page to get a prompt past the hook: a control without a source is not yet counted.

## Check
The hook `census-first` refuses a write to a file under `docs/editor/prompts/` (any route: Write, Edit, MultiEdit, the shell) when the census is missing, a row has no source, a quoted label is no census row, or a row is on no page or on two, and names each fault. `layout.json` `"census": { "file", "pages", "prompts", "exempt" }` moves the places and adds exceptions. A project that updates the kit takes the hook with `"enable": ["hooks/census-first.mjs"]` in `layout.json`.
