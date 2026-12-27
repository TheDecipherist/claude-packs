<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# prove-choices-differ

`prove-choices-differ`, a skill of the `sound-design` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/sound-design/skills/prove-choices-differ/SKILL.md)

> Use when a choice control (a waveform, a mode, an algorithm or a curve selector) is added or its options change.

A selector whose two options null against each other is one option with two names.

Always do:
1. Render every option with the same note and level, and every other control set where the choice is audible (an LFO shape at depth 0 or a filter type with the cutoff open nulls on its own). Name those settings in the report.
2. Measure the N by N difference between the renders, as in `spread-probe`.
3. Fail the control when any two options null at those settings, and name the pair.

Never do:
- Count the options of a choice as a feature before the N by N difference is measured.
