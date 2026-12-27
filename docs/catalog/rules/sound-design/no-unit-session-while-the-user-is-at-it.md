<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# No hardware session runs while the user is at the device, unless the conversation asks for it

`no-unit-session-while-the-user-is-at-it`, a rule of the `sound-design` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/sound-design/rules/no-unit-session-while-the-user-is-at-it.md)

A recording row was started on the connected synth while the user was playing the same unit for their own comparison, minutes after the lead had said the recordings would wait (KWB-508). The session sent edit-buffer changes and notes to a unit the user's hands were on: their comparison was spoiled and the take was no measurement.

Always do:
- Start a session on a connected unit (a recording, a bank comparison, a dump request, a probe) only when the conversation asks for it, or the user has said the unit is free. Take "the user is at the device", "the user is playing it" or "recordings wait" as a stop that holds until the user lifts it, never as a pause that ends with the next idle moment.
- Say before a session that the unit will be used and what it will change in the edit buffer, and list afterwards anything left changed.
- Let a session tool refuse while another process holds the MIDI port, and say so, rather than open the port beside it. One agent on the unit at a time (`compare-a-bank-on-the-unit`).

Never do:
- Start a session because the queue has a row waiting, or because the last one finished.
- Treat a quiet port or a silent input as proof that nobody is at the unit.

## Check
Rule text only: whether the user is at the device is known only from the conversation. A session tool may refuse when another process holds the MIDI port, which is its own test, not this rule's.
