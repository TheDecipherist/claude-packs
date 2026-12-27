<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# An effects unit can be heard with no DAW: it carries its own audition source

`effects-have-an-audition-source`, a rule of the `instrument-shell` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/instrument-shell/rules/effects-have-an-audition-source.md)

An effect that only runs inside a host cannot be listened to in a standalone build or checked by a person who has no host open.

Always do:
- Give the unit a built-in source it can be fed from: a click, a sustained pad chord, a transient drum pattern and a moving-pitch lead, all generated in code (no embedded sample).
- Keep test signals for measuring: an additive one, a periodic one and a ramped one, each with a click probe at zero.
- Route the source through the same path as host input, so what is heard is what is rendered.
- Judge a unit's presets with the one that shows them, measuring the preset-to-preset spectral difference.

Never do:
- Ship an effect whose only input is the host.
- Audition through a path the plugin never uses in a host.
