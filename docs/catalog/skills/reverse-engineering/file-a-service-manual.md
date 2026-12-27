<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# file-a-service-manual

`file-a-service-manual`, a skill of the `reverse-engineering` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/reverse-engineering/skills/file-a-service-manual/SKILL.md)

> Use when a service manual, service notes, a schematic set or a parts list arrives for a machine, before its sheets or chips are read, or to ask which of its chips the library holds.

The library (`~/projects/reference-library`, or `REFERENCE_LIBRARY`) holds each chip once, for every machine that uses it, and each machine's circuits once. A run that reads a second machine's manual reads only what the first left unread. The law is `chips-are-filed-once`; `library-first` refuses a copy kept in a project and a chip filed again.

Check the library's open branches and worktrees too (`chip-search` reads them and says NOT ON MAIN; by hand: `git -C <library> worktree list`, `git -C <library> branch --no-merged main`): a hit there is landed on main before it is used or duplicated, never converted or written again (KWB-477).

Always do:
1. Look the machine and the file up first (`chip-search`): `node .claude/tools/chip-search.mjs --model <model>` and `--brand <brand>`. A manual the library holds already (same name, page count and SHA-256 against its `archive.json`) is not converted again; another edition is a new source, named by its edition.
2. Put the PDF in the archive beside the machine's other files (`~/projects/eproms/<Brand>/<Model>/`, never in a git repository's tracked files), and convert it with `pdf-to-md` into `service-manuals/<brand>/<model>/`, every page rendered at 300 dpi. Write the folder's `archive.json`: the PDF's name, bytes, SHA-256 and pages. List the pages with little text: they are drawings, read from their renders.
3. Write the parts list as a file, one part a line with its reference (`IC6 HD6417750`), from the manual's parts list and every sheet's ICs, in `out/scratch/` of the project that needs it. Count the lines.
4. Sort it before anything is read: `node <library>/tools/chip-plan.mjs <parts file>`. Write its three counts (filed, variant, new) into the run's progress: they are what the library saved.
5. Record the machine on every `filed` and `variant` page at once: `chip-plan.mjs <parts file> --record project=<project>,brand=<brand>,model=<model>,commit=<the project's commit>`. Nothing about those parts is read again: their pages are cited by path.
6. For each `new` part, ask `chip-search --similar <number>` for a filed chip under an unrelated number, and compare the candidate's page with the new part's data sheet: function, pinout, supply. The same chip gets the number added to its page (`Also printed as:`) and is recorded; another part gets its own page.
7. Brief agents on the `new` parts only, one chip each (`read-a-circuit-diagram` step 5), and on the sheets, one each (its steps 1 to 4), with the library's paths to write into and the parts list's sorting in the brief.
8. A new page for a number the library resolves to another page says why: `Distinct from: <the filed part> (why)`, a fact from both sheets.
9. Rebuild and check the library: `node tools/build-index.mjs`, then `--check` (no chip filed twice, the index current), `node tools/ingest.mjs`, commit there by name, push. Then `chip-search --part` for three of the new parts and three of the recorded ones finds each.
10. Keep in the project only `change-order.md` and `code-check.md` (the reports set against the code), and cite the library's pages by path.

Never do:
- Read, convert, search for or brief an agent on a part the plan sorted as `filed` or `variant`.
- Keep a converted page, a chip page, a data sheet or a circuit report in the project.
- Decide that two numbers are one chip from their look or a similarity score alone.
- Convert a manual the library already holds because opening the PDF was quicker.

Report: the manual's pages and figures, the drawing pages, the plan's three counts, the pages written and recorded, and what stayed `[gap]` (a chip with no data sheet found, with every search made).
