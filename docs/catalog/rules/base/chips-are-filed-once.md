<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A chip is filed once, in the reference library; a later machine only records itself on its page

`chips-are-filed-once`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/chips-are-filed-once.md)

A chip read for one machine was read again for the next, and a project kept its own copy of every page it filed: vsynthgt held 96 chip pages and 25 circuit reports the library also held, 3 of them already drifted from the library's (KWB-443). And a chip the library held was not found under another maker's number: `JRC4580` answered "not in the library" while the NJM4580 page sat under `chips/jrc/` (KWB-444). The user, 2026-12-19: "when we process new service manuals, if we already have chips in the library we shouldnt need to process them again".

Always do:
- Sort a service manual's parts with the library's `tools/chip-plan.mjs <parts list>` before any sheet or data sheet is read: `filed` (the number is a page's own or an alias), `variant` (the same chip under another maker's prefix or a package, grade or speed suffix: NJM4580D, JRC4580 and RC4580 are one chip) and `new`. Brief, read, find and convert only the `new` ones (the `file-a-service-manual` skill).
- Record each `filed` and `variant` part with `chip-plan.mjs <parts list> --record project=,brand=,model=,commit=`: the machine's seen-in row, once, and the printed number on the page as `Also printed as:`, so the next lookup finds it by that number.
- Use `chip-search --similar` to find candidates for a `new` part that may be a known chip under an unrelated number, and treat each as a lead: one chip only when the pages agree on function, pinout and supply.
- Write a page that is truly another part with a line `Distinct from: <the filed part> (why)`, the reason a fact (another die, another revision's sheet, another package with its own pin drawing).
- Write chip pages, data sheets, circuit reports and netlists in the library's own place (`chips/<maker>/<part>/`, `service-manuals/<brand>/<model>/circuits/`) and cite them from the project by path.
- Keep in a project only what is the project's own beside the reports: `change-order.md`, `code-check.md` (the table setting the reports against the code), and what its layout names in `guards.libraryFirst.keep`.

Never do:
- Read, convert or brief an agent on a part `chip-plan` sorted as `filed` or `variant`.
- Make a new `chips/<maker>/<part>/` folder for a part the library resolves to another page; `library-first` refuses it.
- Keep a copy of a library page in a project, or edit one left there; `library-first` refuses both, and lets a delete through.
- Merge two parts because their numbers look alike or a similarity search scored them close: a wrong merge puts two parts' facts on one page.

## Check
`library-first` (hook) refuses a chip page, data sheet or circuit report written inside a project, and a new part folder in the library for a part its resolver (`tools/chip-plan.mjs`, one core per number in `tools/part-core.mjs`) says is filed. The library's `build-index --check` fails on one chip filed twice without a `Distinct from:` line, and its `tests/part-core.test.mjs` plants a match-everything and a match-nothing resolver and sees both red.
