<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# byte-reach

`byte-reach`, a skill of the `reverse-engineering` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/reverse-engineering/skills/byte-reach/SKILL.md)

> Use when a patch decode needs a progress number, or when asking how much of a stored record is still unmapped.

Always do:
1. Perturb every byte of every record and render; count the bytes that change no sound (the deaf count).
2. Report the deaf count with each step: it must fall as the map grows.

Never do:
- Report progress as lines of notes instead of bytes mapped.
