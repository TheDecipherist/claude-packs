<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# settings-layer

`settings-layer`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/settings-layer.mts)

Every plugin has a settings layer with the standard settings, and its standalone shows no JUCE Options button (audio-core's `settings-layer-owns-the-devices`; the user, 2026-11-10: "any plugin should always have a way to access a settings area with all the standard settings"). (PreToolUse)  refuses a write to a file of the settings layer (layout.json "settingsLayer": { "files": [...] }) that leaves out a standard setting the layer had, or a new layer that lacks one; and a CMake write that adds a JUCE Standalone without JUCE_USE_CUSTOM_PLUGIN_STANDALONE_APP (JUCE's own window, with its Options button). Only what a write adds is refused, so an old project's other edits pass; doctor names what it still lacks. --status      exit 1, saying why, for a JUCE plugin with no settings layer declared, one missing a standard setting, or a standalone in JUCE's own window (doctor runs it) --selftest    proves it The standard settings are lib/settings-standard.mjs; the layer names each by its id as a string literal. A file is judged in its own checkout, by that checkout's layout.json.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
