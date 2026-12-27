<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# census-first

`census-first`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/census-first.mts)

Refuses an edit-layer image prompt until the census (every control, each with its manual page or firmware address) and the pages exist, every quoted label is a census row, and every row is on exactly one page

census-first: an edit-layer image prompt is written from the machine's census, never from memory (KWB-522). PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash): a write to docs/editor/prompts/**/*.md (any route, lib/writes.mts) is refused unless, in the file's own checkout: 1. docs/editor/census.md exists and is a table | name | section | kind | range | source |; 2. every census row names a source: a manual or service-manual page ([MAN p.40]), a firmware address ([FW 0x1A2B]) or one of every-law-has-a-source's other tags with where to look; 3. every label the prompt prints in double quotes is a census name, a section, a value of a range, a page name, a house label (VOLUME, OCTAVE, FAV, SAVE, EDIT, PANEL, SETTINGS, "by <maker>") or a declared exception: layout.json "census": { "exempt": [...] }, or a `<!-- census-exempt: "NAME", "display text" -->` comment in the prompt; 4. docs/editor/pages.md (| page | controls |) puts every census row on exactly one page. layout.json "census": { "file", "pages", "prompts" } name other places. The refusal names what is wrong, with the skill's step. --selftest: proves it. A judge: it writes no file. The census and pages a call writes itself count as written.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
