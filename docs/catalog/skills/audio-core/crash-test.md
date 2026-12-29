<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# crash-test

`crash-test`, a skill of the `audio-core` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/audio-core/skills/crash-test/SKILL.md)

> Use when a plug-in nears a release or a landing crash-gate refused, when a host crashed with the plug-in (duplicate, reload, close), or when its lifecycle gate is built.

The law and the case list are `crash-test-the-host-lifecycle`; `crash-gate` reads the report.

Always do:
1. **One harness, one case per process.** A test executable `crash_gate <case> [--plant]` linked against the plug-in's shared code, making each instance with `createPluginFilter()` as the host's wrapper does, never a hand-wired processor. A runner starts it once per case (CTest: one `add_test` per case), with a deadline, and fails on a non-zero exit, a signal or a sanitizer line in the output.
2. **The sanitizer preset** (`CMakePresets.json`, its own build folder), compile and link:
   - `-fsanitize=address,undefined -fno-sanitize-recover=all -fno-omit-frame-pointer -g`
   - libc++: `-D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_DEBUG`; libstdc++: `-D_GLIBCXX_ASSERTIONS`; MSVC has `/fsanitize=address` only, so run the UB pass with clang-cl.
3. **Each case drives the calls in the host's order** and checks every output sample: finite, and peak within a sane bound (say which). A case that plays nothing when it should also fails.
   - `duplicate`: the original processes on its own thread while the main thread reads its state, builds the copy, sets the state, prepares and processes it. Run it with every load source as the original's state.
   - `hostile-state`: lengths 0, 1, inside the header, at each field's edge and one short of whole; seeded random bytes, with and without the right magic; the kept blob of each released version.
   - `editor`: run on the message thread and pump it, so pending async loads and timers land after the close.
4. **Plant one fault per case and see it red** before the case counts: a build flag or an argument only the test build reads, never in the product. `duplicate`: an out-of-range read in the replay; `reload`: a source's index past the bank; `prepare`: a buffer sized from the first block; `hostile-state`: the length check left out; `editor`: an attachment outliving its control; `instances`: a shared static written without a lock or an index.
5. **pluginval** on the ordinary (not sanitized) VST3 and AU: `which pluginval` or `/Applications/pluginval.app/Contents/MacOS/pluginval`, then `pluginval --strictness-level 10 --validate-in-process --validate <plugin>` under a timeout. Not installed: tell the user, name https://github.com/Tracktion/pluginval, and write `"verdict": "missing"` with why.
6. **The runner writes the report**, never by hand, and commit it on the branch:
   ```json
   { "code": "<node .claude/hooks/crash-gate.mjs --key>", "verdict": "pass",
     "sanitizers": ["address", "undefined"], "hardened": true,
     "cases": { "duplicate": { "verdict": "pass", "plant": "red" }, "reload": {}, "prepare": {},
                "hostile-state": {}, "editor": {}, "instances": {} },
     "pluginval": { "verdict": "pass", "strictness": 10 } }
   ```
   Every case takes `verdict` and `plant`. A plug-in with no editor, or a format that allows one instance, writes `"none": "[deferred] why"` for that case (`editor`, `instances` only). The path is `build/evidence/crash.json`; where evidence is write-once, a new `build/evidence/**/crash*.json` each run.
7. **A red case is a bug**: log it, keep the case as its test, fix, run the case again.

Never do:
- Loop the cases inside one process, or start them from a process that already loaded the plug-in.
- Mark a plant red without having run it, or tune a bound until a case passes.

## Project settings
`layout.json` `"crash": { "code": [...], "report": "..." }` names the code and the report where the defaults (the app, audio, engines, dsp and params folders; `build/evidence/**/crash*.json`) do not fit; `"crash": false` turns the gate off for a project that ships no plug-in.

## Output
The harness and preset paths, each case's verdict and plant, pluginval's result, and the report's path.
