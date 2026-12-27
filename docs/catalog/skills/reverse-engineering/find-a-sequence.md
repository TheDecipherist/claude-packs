<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# find-a-sequence

`find-a-sequence`, a skill of the `reverse-engineering` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/reverse-engineering/skills/find-a-sequence/SKILL.md)

> Use when stored music (a pattern, a demo song, a sequencer ROM) must be found in an image and proven.

Always do:
1. Find the record shape: an offset that is zero in every record picks the stride and phase; notes fall in 24 to 100 and velocity in 1 to 127.
2. Prove by arithmetic: deltas sum to whole bars (96 ticks per 4/4 bar at 24 PPQN; 384 for a four-bar pattern) on every pattern.
3. Record the format, never the notes (`firmware-stays-out`).

Never do:
- Call a run a sequence before its bars sum.
