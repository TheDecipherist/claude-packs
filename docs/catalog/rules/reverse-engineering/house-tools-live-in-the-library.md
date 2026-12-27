<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A disassembler or an emulator is written once, in the reference library, never inside one project

`house-tools-live-in-the-library`, a rule of the `reverse-engineering` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/reverse-engineering/rules/house-tools-live-in-the-library.md)

A tool that serves every machine with that processor belongs where every run looks first. Three sessions wrote the same 6809 disassembler, two of them twice, before the house collection existed; a 6809 interpreter lived in one rebuild's tests, where the next 6809 machine would never look (the user, 2026-11-13: "new disassemblers should never be in a project ... it now should be in the library with everything else thats used globally").

Always do:
- Look in the reference library's `toolchain/` shelf first (`claude-packs toolchain`, the `re-toolchain` skill), and use what is there.
- Write a missing disassembler in `toolchain/disassemblers/FAMILY/`, with its row in that folder's README; write a missing emulator's CPU core in `toolchain/emulators/FAMILY/`, with a README whose first line names its families.
- Keep in the project only what is the machine's own: its memory map, its peripherals, its test rig around the shared core.
- Prove a new disassembler opcode for opcode against a reference disassembler run as a program, on the same bytes (`prove-a-disassembler`).
- Measure a tool the second time it is needed, and make it refuse loudly, with a diagnostic, instead of returning nothing.

Never do:
- Write a disassembler in a project's `tools/`; `disassembler-in-the-library` refuses it.
- Write or extend an emulator or interpreter (a CPU or DSP core: a run loop over decoded instruction words, a dispatch on the opcode, registers and memory) in a project's `tools/` or `tests/`, or brief an agent to; `emulator-in-the-library` refuses the file and the brief (KWB-474, KWB-475). The project's part is the rig that imports the library's core and drives it.
- Copy a third-party emulator's or disassembler's code into the library or a project: run it as a separate tool, and list it in `toolchain/third-party.md`.
- Port one. Nothing is ported: MAME's `unidasm` runs only as a black-box reference program.

## Check
Lesson check: `disassembler-in-the-library`. Hook: `emulator-in-the-library` (a project switches it on with `"enable": ["hooks/emulator-in-the-library.mjs"]`; `guards.emulator.allow` names a file that only looks like a core). At the end of a session git-guard also names the unmerged branches of the reference library and of `guards.git.linked`, so a finished core on a library branch is landed (KWB-476).
