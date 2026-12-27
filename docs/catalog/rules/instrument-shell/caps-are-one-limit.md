<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A pool's cap, its grid and its counter type are one number, and overflow is refused aloud

`caps-are-one-limit`, a rule of the `instrument-shell` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/instrument-shell/rules/caps-are-one-limit.md)

A pool whose cap is written in three places holds three limits, and the smallest one wins silently.

Always do:
- Declare the cap once, and derive the grid size, the arrays and the counter's type from it. The counter's type holds the cap with room.
- Refuse an overflow where it happens, say so in the UI or the log, and keep the pool intact.

Never do:
- Write the same limit as a literal in two places.
- Drop an item past the cap without saying so.
