<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A clock is proved in the audio, by changing the tempo

`measure-the-clock-in-audio`, a rule of the `midi` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/midi/rules/measure-the-clock-in-audio.md)

Always do:
- Measure the audio, not the arithmetic. Push an impulse through the real processor.
- Change the tempo to catch a dead clock. Every division test passes on a clock that never arrives.
- Test the raw-pulse path alone: no playhead, just `0xF8`.
- Test internal against a host with two tempo pairs, one the mirror of the other.
- Assert absolute beat alignment. A spacing test cannot see a phase error.
- Give a stub playhead an advancing position.
- Derive position from the host. An integrated position is wrong for ever after a jump.
- Land each tap on the grid at an absolute time, and when a parameter changes type, grep every gate that reads it.
- Round event offsets to the nearest sample, never truncate them.
- Use 90 and 140 BPM as well as 120: 120 lands on whole samples and passes with wrong arithmetic.
- Make a random-mode choice (an arp's note pick) a pure function of the absolute step, so a locate replays the same notes.

Never do:
- Scale an absolute time (a flam) with the tempo: it does not move when the tempo does.
- Write the resolved tempo into the unit's own BPM field. It makes external sync look perfect and quietly turns internal into the host's tempo.
- Place every clock byte at sample zero of a block.

## Check
Lesson checks for this rule: `clock-not-at-sample-zero`, `no-tempo-writeback`, `position-not-integrated`, `stub-playhead-advances`.
