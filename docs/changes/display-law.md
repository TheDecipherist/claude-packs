## Added

- audio-core: the rule `values-shown-by-their-law`: every control shows its value by its parameter's display law, never the raw stored number, and a centred control's ring lights from its zero (KWB-578, KWB-579).
- audio-core: the rule `modulated-controls-show-it`: a control the modulation matrix, a free envelope recorder or automation reaches shows the applied value on its own ring, and the knob stays put (KWB-580).
- synth-creator: an opt-in proof in app-proof's controls report, `appProof.controls.display`: no raw value shown, centred rings from their zero, a live modulation ring, and each plant seen red (KWB-578, KWB-579, KWB-580).

## Changed

- audio-core: `design-the-edit-layer`'s census has the columns "zero" and "shown as", and `new-panel-control` asks for the display law and the zero (KWB-578, KWB-579).
