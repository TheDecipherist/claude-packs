<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# emulator-in-the-library

`emulator-in-the-library`, a hook of the `reverse-engineering` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/reverse-engineering/hooks/emulator-in-the-library.mts)

Refuses an emulator or interpreter written in a project's tools or tests, and a brief that asks for one there; the reference library holds it

PreToolUse (Write|Edit|MultiEdit|NotebookEdit|Bash, and Agent|Task): an emulator or interpreter (a CPU or DSP core) is written once, in the reference library's toolchain/emulators/, never in a project's tools/ or tests/ (rule house-tools-live-in-the-library; vsynthgt KF-1704: the WSP machine, seven Python files, grew round by round in a project, and no check read an emulator). Judged: - what a write leaves in a project's tools/, tests/, scripts/ or bench/: a file with a run loop over a program's instruction words, a dispatch on an opcode and machine state is refused, new or extended (lib/emulator-shape.mts says how it is read; KWB-474); - an agent's brief that asks for an interpreter or emulator to be built or extended under a project path (KWB-475). A rig that imports a library emulator and drives it, a MIDI parser, a DSP loop and a state machine pass. layout.json guards.emulator.allow (globs) names a file that is not one. `--selftest` proves it. On the hook contract (typescript order W4): a judge; nothing is written.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash|Agent|Task`
