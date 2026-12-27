<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Phase, sample rate and coefficients are computed in `double`

`double-where-precision-matters`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/double-where-precision-matters.md)

Always do:
- Keep the sample rate, phase accumulators, phase increments and tempo/clock positions in `double`.
- Compute filter coefficients in `double`. Store them as `float` only after they're normalised.
- Keep slew states (the value a slew limiter or glide moves toward its target) in `double`: a float state stalls short of its target.
- Use a `double` accumulator (or pairwise summation) for RMS, energy, metering and any long running sum.

Never do:
- Declare `float sampleRate`, `float phase` or `float phaseInc`. Float phase drifts audibly over long notes and slow LFOs; sixteen clocks synced to tempo need the precision.

## Check
`.claude/checks/float-phase-or-rate.json` (lesson-checks hook) blocks new `float` declarations of sample rate, phase or phase increment.
Lesson check for this rule: `float-phase-or-rate`.
