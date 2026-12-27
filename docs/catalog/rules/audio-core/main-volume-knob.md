<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every plugin has a main volume knob, and it is never hidden

`main-volume-knob`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/main-volume-knob.md)

The user (2026-12-20): "A plugin should always have a MAIN VOLUME knob". The player reaches for the master level first, in whatever window is open.

Always do:
- Give every plugin a main volume knob: the master output level, a real host parameter (automatable, saved with the state), its law in dB with minus infinity at its foot.
- Keep it visible at all times: in the plugin's header or panel, and in the header of every full-window layer (an edit layer, a settings layer), so no layer hides it.
- On a reproduction, draw it as the machine's own volume control where the machine has one.
- Put a "main volume" row in the look census of every page and layer header, so the look gate asks for it.

Never do:
- Hide the main volume behind a menu, a tab or a layer.
- Make it a fixed gain, or a control that is not a parameter.
