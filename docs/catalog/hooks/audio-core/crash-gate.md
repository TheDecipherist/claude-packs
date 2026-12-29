<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# crash-gate

`crash-gate`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/crash-gate.mts)

Refuses to land or release a plug-in whose host lifecycle paths were not crash-tested, under sanitizers, for the code as it stands

crash-gate (PreToolUse, Bash): a plug-in project does not land changed code, and does not release, without a crash test of the host's lifecycle paths that passed for that code (KWB-570: a duplicated track crashed the host, on a path no test had run). A plug-in project is one whose CMakeLists.txt calls juce_add_plugin, or whose layout.json has "crash": { "code": ["src/**"], "report": "build/evidence/**/crash*.json" }   ("crash": false turns the gate off) It judges a landing (`git merge <branch>` on a trunk) of a branch that changed that code, and a release (a new `v*` tag, or `gh release create`). The report (the crash-test skill's runner writes it, committed) must carry the code's key (`--key`), the address and undefined sanitizers, the hardened library, every case passing with its plant seen red, and pluginval at strictness 10 or why it is missing (lib/crash-report.mts). `--selftest` proves it. A judge on the hook contract: it writes no file.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
