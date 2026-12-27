<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# trace-parameter

`trace-parameter`, a skill of the `audio-core` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/audio-core/skills/trace-parameter/SKILL.md)

> Use when a control sounds wrong, reads wrong, zips, jumps or does nothing; when the display and the sound disagree; or before changing how a parameter maps to its range.

This skill is read-only: it reports, and changes nothing.

Always do:
1. Name the parameter by its ID. Find its definition (parameter layout, range, skew, default, value-to-text).
2. Follow each hop and write down `file:line` and the exact transform at each:
   1. host or automation value (normalized 0 to 1);
   2. parameter tree, then the cached pointer (or the parameter snapshot for the block);
   3. smoothing: which smoother, what ramp time, and is it reset in `prepareToPlay`;
   4. the mapping to physical units (Hz, dB, ms), and where that function lives;
   5. per-voice or per-sample use in the DSP;
   6. the audible result: render a short sweep of the parameter and run `measure-tone` if the sound itself is in question.
3. Follow the other branch: parameter → editor attachment → widget → displayed text. Write down the mapping used there.
4. When the sound moved after UI work, diff the DSP and the parameter table against the reference first, before concluding on the editor branch of step 3. Read defaults from the running plugin, not from the source. Check a wrong binding's neighbours (the controls on either side of it in the table), since a shifted row moves several. Check the provenance column first: where a value came from says which source to trust.
5. Search for any second computation of the same value: `grep` for the parameter ID, its member name and its unit conversion.

Never do:
- Change code: this skill only reports.
- Trust the source over the running plugin for a default.

## Report
A hop table with the columns Hop, `file:line`, Transform and Units. Then a list of findings, each tied to its rule:
- a second formula (`one-formula-per-value`);
- missing or wrong smoothing (`smooth-continuous-parameters`);
- a stepped value not snapped (`discrete-params-snap`);
- a lookup per block (`cached-parameter-pointers`);
- a unit or range mismatch;
- a hop that never runs.
