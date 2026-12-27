<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# gpu-golden-update

`gpu-golden-update`, a skill of the `gpu-painter` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/gpu-painter/skills/gpu-golden-update/SKILL.md)

> Use when the user confirms a visual change is intended and asks to update the golden images.

Always do:
- Show the user the old golden, the new render and the diff for every scene that will change, and wait for a yes.
- Update only the scenes that were approved. Log the change, and why, in the project's changes or bugs file.

Never do:
- Update goldens to make a failing test pass without the user's approval of the images.
- Update every scene when only some were meant to change.
