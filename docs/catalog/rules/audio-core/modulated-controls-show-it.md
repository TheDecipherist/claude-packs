<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A modulated or automated control shows the applied value on its own ring, and the knob stays put

`modulated-controls-show-it`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/modulated-controls-show-it.md)

A free envelope recorder and a modulation matrix moved parameters while every knob sat still, so the player could not see what was moving what (KWB-580).

Always do:
- Ring every control that a modulation source (an LFO, an envelope, the modulation matrix) or an automation-like source (a free envelope recorder, host automation where the editor knows of it) reaches, outside its value ring, and show on it the live applied value.
- Give each kind of source its own ring, told apart by place (inner or outer) as well as colour (`panel-colour-safe`): one for modulation, one for automation.
- Leave the knob and its value ring at the user's setting: only the outer rings move.
- Read the applied value the engine used, through an atomic the audio thread writes (`audio-ui-thread-handoff`), at the display's pace, repainting the ring alone.
- Put the number of connections of `modulation-by-drag-and-drop` on the modulation ring.
- Draw no ring on a control nothing reaches, and none under a layer that covers it (`hidden-under-a-layer-is-idle`).
- Ask the gate (owed unless the layout turns off `appProof.controls.display`, KWB-626): `"mod_ring": "live"`, a routed source seen moving the ring in the launched app, with the plant `static-mod-ring` (a ring that never moves) seen red.

Never do:
- Move the knob to show modulation or a free envelope.
- Work the value out again in the editor from the source and the depth.
