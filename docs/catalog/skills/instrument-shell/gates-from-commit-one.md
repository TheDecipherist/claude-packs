<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# gates-from-commit-one

`gates-from-commit-one`, a skill of the `instrument-shell` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/instrument-shell/skills/gates-from-commit-one/SKILL.md)

> Use when starting a new instrument, or when asked what gates a unit needs.

Always do:
1. Start from the skeleton, with its gates wired into ctest.
2. Give each gate an in-process fault injection, and see it red.
3. Write to the state you inject: an injection that passes means dead code or a missing check.
4. Gate: clock, render reproduces, byte-exact round trip, spread, panel hit test.
   - Gate the app the user opens, from the first sound (`the-launched-app-proves-the-step`): the launched standalone sounds from a key and a MIDI note with no environment and its plist holds every usage description; one control of each template changes the audio through its real input; every surface follows every patch load; every patch keeps its voice mode's law. A harness that wires its own inputs proves the harness (KWB-372 to KWB-375).
5. Gate the plugin as a host sees it: pluginval at strictness 10 on every format the build makes, and `auval -v` on macOS, finishing in under 30 s. These are what `host-parameters-at-scale` demands at release; here they hold from commit one.
6. Audit for dead bindings, and for fields decoded but never read.
7. Test the gate itself, against a known-good unit and a known-bad one.
8. Name in a verdict which half of an AND failed.
9. Build the per-program RMS probe and the patch inspector (`patch-inspector`) before the first listening session.
10. Name where the skeleton comes from. The kit ships none and generates none: say which project or template the new unit starts from.

Never do:
- Add gates after the bugs: nine units shipped deaf that way.
- Skip a host gate because its tool is missing: a gate that does not run passes nothing.

## The host gates in ctest

The kit describes the skeleton; it ships none. Put these lines in the plugin's `CMakeLists.txt`, after `juce_add_plugin`, with `enable_testing()` once at the top. `<Target>` is the plugin target, and the AU line takes the codes from its `PLUGIN_CODE` and `PLUGIN_MANUFACTURER_CODE` (`aumu` for an instrument, `aufx` for an effect):

```cmake
find_program (PLUGINVAL pluginval REQUIRED)
get_target_property (VST3_BUNDLE <Target>_VST3 JUCE_PLUGIN_ARTEFACT_FILE)
add_test (NAME pluginval COMMAND ${PLUGINVAL} --strictness-level 10 ${VST3_BUNDLE})

if (APPLE)
    # a script that copies <Product>.component in, runs auval, and removes the copy (below)
    add_test (NAME auval COMMAND <copy-validate-remove script> aumu <Plug> <Manu>)
    set_tests_properties (auval PROPERTIES TIMEOUT 30)
endif()
```

- pluginval exits 1 when any test fails, so ctest reads it as is. `REQUIRED` stops the configure where pluginval is not installed, rather than leaving a gate out.
- `auval` finds only an installed component, under `~/Library/Audio/Plug-Ins/Components`, which is outside the project: `stay-inside` stops the session on a write there unless the owner has said yes. Ask once; with the yes, name the bundle in `.claude/layout.json` (`"guards": { "stayInside": { "pluginCopies": ["<Product>.component"] } }`, the VST3 bundle too where a gate needs it) and record the yes in the project's decisions. Then the gate itself copies the built bundle there, runs `auval`, and removes its copy whatever the verdict, so nothing is left installed. Never `COPY_PLUGIN_AFTER_BUILD TRUE`: it writes there on every build, where no hook sees it. With no yes, register the test `DISABLED TRUE` with the reason beside it: ctest lists it Not Run, never as a pass. The `TIMEOUT 30` is the 30 s the release law asks for.
- Each format the build makes gets its own pluginval line (`<Target>_AU` too, on macOS).
- See each one red once: a parameter whose state does not restore fails pluginval at 10, and a wrong subtype code fails `auval`.
