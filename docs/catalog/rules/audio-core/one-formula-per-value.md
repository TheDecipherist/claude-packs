<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A value the user sees and the sound uses comes from one formula

`one-formula-per-value`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/one-formula-per-value.md)

Always do:
- Put each mapping (normalized value to Hz, dB, ms, ratio, semitones, note name, tempo-synced time) in one function, and call that same function from the DSP, the display text and the host's value-to-text.
- When a mapping changes, change it in that one place, and add a test that checks DSP and display agree at the ends and in the middle of the range.
- Convert each unit between an imported or shared component and the engine's 0..1 ids in one adapter, declared once; when callers disagree, fix the unit before refitting any law.

Never do:
- Re-derive a display value in the editor ("cutoff = 20 * pow(1000, v)") next to a different formula in the DSP.
- Round or clamp differently in the display than in the sound.

## Check
`trace-parameter` reports any second formula it finds for the same value.
