<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A control that does nothing in the current patch is dimmed, and follows the patch at once

`a-control-that-does-nothing-is-dimmed`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/a-control-that-does-nothing-is-dimmed.md)

A pulse width that does nothing on a saw wave, a sync control with sync off and a second layer's controls in a one-layer voice looked alive and changed nothing, so the player turned them and heard silence (KWB-497).

Always do:
- Dim (disable) every control the current patch makes idle, visibly: not drawn like a live control, not reachable by a drag.
- Take what is unavailable from the firmware or the manual, with its source tag (`every-law-has-a-source`), never from a guess; keep the table of "unavailable when" in the data, one row per control.
- Re-evaluate the dimmed state on every change of the patch or of the related control, at once, from every source.
- Prove it in the `acts` gate (`the-launched-app-proves-the-step`): press a dimmed control and an enabled one through the window's peer; the dimmed one changes nothing, the enabled one does. Plant "a dimmed control that still acts" and see it red.

Never do:
- Hide an idle control instead of dimming it, or leave it lit.
- Dim a control on a hunch about the machine.

## Check
No lesson check or hook: which control depends on which is the machine's own table, so a pattern could not know it. The proof is the `acts` gate with its plant, and `design-the-edit-layer`.
