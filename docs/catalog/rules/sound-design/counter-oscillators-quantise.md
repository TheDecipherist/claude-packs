<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A counter-clocked oscillator's pitch is an integer divisor, and the model rounds it

`counter-oscillators-quantise`, a rule of the `sound-design` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/sound-design/rules/counter-oscillators-quantise.md)

A machine whose oscillator counts clock ticks per cycle has no drift and a coarse pitch step near the top. One machine's example, clocked at about 1.96 MHz, so C4 is a divisor near 7,490 and 16 kHz one near 122: a step of about 0.0023 semitone at C4 and 0.145 near 16 kHz. A float phase increment hides that step, and a bank tuned against the machine drifts from it exactly where the step is largest.

Always do:
- Ask of each oscillator whether it is a counter. If it is, derive its pitch from an integer divisor and round the divisor the way the machine does.
- Test the rounding at the top of the range, where the step is widest, and at one low note, where it is not.
- Take the range from the machine's own divisor table; where it shifts the table index per octave, model the shift.

Never do:
- Add drift or a float increment to a counter oscillator to make it sound alive.
- Test it at middle C alone: the step is a fraction of a cent there (0.23 cent in the example).
