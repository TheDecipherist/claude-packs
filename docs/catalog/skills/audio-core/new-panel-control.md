<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# new-panel-control

`new-panel-control`, a skill of the `audio-core` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/audio-core/skills/new-panel-control/SKILL.md)

> Use when adding a control to a panel or page, or changing what an existing control does. Also /new-panel-control.

Always do:
1. **Use the shared piece.** Find the shared control component (knob, slider, switch, segmented button, handle) and place it. Never draw a control by hand.
2. **Its state indicator, decided with its kind** (the user, 2026-11-13, after the Supernova II's buttons turned out to light red in the centre when on). When you decide what kind of control it is, decide too whether it shows its state, and how: an LED in it or beside it (its colour, its place, lit and unlit), a ring or arc of LEDs, a lit legend, a pointer only, a value on the display, or nothing. Read it from the reference and the manual; a photo shows only the states it caught, so look for one with the light on. Where neither settles it, ask the user; with nobody there, take what the unit's photos show and mark it unconfirmed. Write it in the control's table row as `indicator`: its kind, colour, its states (off, on, flashing, dimmed) and what drives each (the parameter, a radio group, a mode, the firmware's LED map). The shared piece draws every state, and `prove-control` proves the light follows the state through the control's own input path.
   Where the control is a mode key or a value key, write four things in its row: what it is exclusive with, what neither lit means, what lights, and what the display shows.
   Give the control a source tag that says what it does (which parameter, which firmware field, or "ours").
   For a lamp, grep the manual for `lit <colour>` and, for a bicolour LED, confirm the 3-pin part on the schematic before choosing its colours.
   A centre-off three-position switch is its own kind of control (two lit ends, a dark middle). An editable readout is a control and gets the house behaviours. Address each screen by an id.
3. **Parameter.** Append the parameter at the end of the parameter table, with a new id that never changes (`parameter-ids-never-change`). Never insert, never reuse an id.
   Give the parameter its display law and, where it is centred, its zero, both in the parameter data with their source (`values-shown-by-their-law`): the readout, the echo and the host's value-to-text call that one function.
4. **Wire all three links.** Drawn (on the page), bound (the control moves the parameter, and the parameter moves the control), carried (the sound changes). Check each one with `prove-control`. Where a modulation or automation source can reach it, it also has the outer ring that shows the applied value (`modulated-controls-show-it`).
5. **House behaviours.** Double click to default, fine drag, wheel, value readout, no keyboard focus, one undo step (`house-control-behaviours`). A row of a browser of things to load is the exception to the double click: it loads that row at once (a single click selects, Return loads, LOAD is only a second way). An ordered lever reads bottom-up: order its members as an existing working lever does, and check its legends top to bottom against index 0.
6. **Look.** Match the page's reference: the control's parts, value placement and spacing (`page-matches-reference-look`). Then read the control as a player would, at its ends and middle: the text is the display law's, never the raw stored number, and a centred ring is dark at the zero and lights from there to each side.
7. **Gates.** Run the behaviour gate, the look gate and the silent-control gate. Each must pass and must still fail on its planted fault.

8. **State and hover gates** (`editor-paints-what-changed`). Where the control is an on/off (a switch, a bypass, a power, a mute) or sits in a container with a hover:
   - Apply what the switch governs in one function (`setLit (bool)`) that sets each governed component and repaints exactly those. Never in a `paint` (`no-state-change-in-paint`).
   - Decide a container's hover with `isMouseOver (true)` or `addMouseListener (this, true)`, never from its own enter and exit alone (`container-hover-includes-children`).
   - Write the switch gate from `switch-gate-harness.md` in this skill's folder: flip the switch at the editor's peer, with no hover between, read the regions the toolkit was asked to redraw (never a fresh snapshot: that repaints everything and runs the parent's paint, which hides the fault), see every governed component inside them and showing the new state when the queued paint runs, off then on. Plant the twin (the look applied in the parent's paint) and see it go red.
   - Write the hover gate the same way: the pointer moved through the peer onto each child keeps the hover, out of the container's bounds clears it; its planted twin (hover from the container's own enter and exit) goes red.

Never do:
- Draw a control by hand, or insert or reuse a parameter id.
- Put a state change in a `paint`.

Report: the parameter id, and the evidence from each step as command plus result.

## Files beside it

- [switch-gate-harness.md](../../../../packs/audio-core/skills/new-panel-control/switch-gate-harness.md)
