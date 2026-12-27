<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# file-a-factory-bank

`file-a-factory-bank`, a skill of the `reverse-engineering` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/reverse-engineering/skills/file-a-factory-bank/SKILL.md)

> Use when a factory bank, a sysex dump of presets, a patch library or a sound set arrives for a machine, or when a project needs a machine's factory sounds, before the file is read or copied anywhere.

A factory bank is another maker's presets: its bytes and its names stay out of every repository, and what leaves it is counts and ranges (`reference-presets-are-statistics-only`). The law is `factory-banks-are-records`.

Check the library's open branches and worktrees too (`chip-search` reads them and says NOT ON MAIN; by hand: `git -C <library> worktree list`, `git -C <library> branch --no-merged main`): a hit there is landed on main before it is used or duplicated, never converted or written again (KWB-477).

Always do:
1. Hash the file (`shasum -a 256`) and look for it before anything else: `grep -rl <sha256> <library>/banks` finds a record that names it, and the archive may hold it already under another machine (one bank shipped by a keyboard and its rack version is one file).
2. Put it in the archive beside the machine's other files (`~/projects/eproms/.../<Model>/Factory sounds/`), under its own name, unless the same bytes are there already.
3. Record it: `node <library>/tools/bank-record.mjs <the archive file> --brand <brand> --model <model> --archive <the archive root>`. A refusal naming a record means it is filed: add nothing.
4. Read its structure from the record (messages, model id, command, address range, payload) against the machine's MIDI implementation: the record size, the patch count, which messages hold what. Two sources before a layout is named (`attribute-the-record`, `sysex-is-a-record`).
5. Decode it in the project that needs it, from its firmware's own parser where there is one, round-tripping every byte, and write back to the record's Decoded section only aggregates with their n: the patch count, the layout, per parameter its range and its count of distinct values.
6. Rebuild the library's index (`node tools/build-index.mjs`, `--check`), commit the record by name there, and push.

Never do:
- Copy the bank into a repository, a test fixture the layout does not name, or a document.
- Write a patch's bytes, its name or a row of its values into the record, a report or a commit message.
- Record the same bytes twice under two machines.

Report: the SHA-256, where the bank is in the archive and every other copy, the record's path, and what the decode measured (or `[gap]` with what is missing to decode it).
