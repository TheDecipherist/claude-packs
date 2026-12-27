<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# making-check-count

`making-check-count`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/making-check-count.mts)

Counts the times a turn was sent back, so a repeat is known

making-check-count (Stop and SubagentStop, after making-check): counts the send-backs of making-check, per session. Three send-backs with the same findings end the turn, and that count is state: making-check (a judge) writes nothing and only reads it, so this recorder keeps it (typescript W4; lib/send-backs.mts). It reads the turn as making-check does (lib/making-check-turn.mts) and refuses nothing. It must run after making-check, so the judge reads the count as it stood before this stop.

## When it runs

- Stop
