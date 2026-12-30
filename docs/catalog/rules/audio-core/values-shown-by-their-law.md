<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A control shows its value by its parameter's display law, and a centred control's ring starts at its zero

`values-shown-by-their-law`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/values-shown-by-their-law.md)

A rebuild's edit layer printed the raw stored number under every control: PITCH read 99 where a player expects -12 or +12, and a cutoff said nothing about where it sat (KWB-579). Its knobs lit every ring from the sweep's start, so a centred PITCH looked like a level turned part way up (KWB-578).

Always do:
- Give every parameter one display law in the parameter data, one function from the stored value to the text, and call that function from the control's readout, the display echo and the host's value-to-text (`one-formula-per-value`).
- On a reproduction, print what the machine prints: its own value, signed around its zero, its enum names and its units, tagged with where that was read (`every-law-has-a-source`).
- Show real units (Hz, ms or s, dB, semitones, cents, %) where a law is measured and sourced.
- Where no law is measured, show the machine's own number and say that the unit of measure is not known (`[gap]` in the parameter's row).
- Carry a centred (bipolar) parameter's zero in the parameter data, with its source: the stored value that reads as zero.
- Light a centred parameter's ring or arc from its zero toward the value: from the top for a symmetric range, from the zero's own angle for an asymmetric one (-12 ~ 0 ~ +102). At the zero, light nothing but the zero mark.
- Light a one-sided parameter's ring from the sweep's start.
- Ask the gate (owed unless the layout turns off `appProof.controls.display` with a reason, KWB-626): the controls report holds `"display": { "raw_shown": 0, "centred_ring": "zero", "mod_ring": "live" }` (the last is `modulated-controls-show-it`), read from the launched app, with the plants `raw-value`, `ring-from-start` and `static-mod-ring` seen red (`the-launched-app-proves-the-step`).

Never do:
- Show the raw stored byte where the machine prints something else.
- Guess a unit or a curve to make a number look physical.
- Decide in the drawing code which controls are centred, or where their zero is.
- Format a value a second time for one page, one layer or the host.
