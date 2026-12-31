<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Recordings live in one folder outside the repo, never in a build or a worktree

`recordings-in-one-folder`, a rule of the `reverse-engineering` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/reverse-engineering/rules/recordings-in-one-folder.md)

A clean-up removed three worktrees' recorded emulator runs from `out/scratch`, and they cannot all be made again. The user: "Recordings should be saved and shared in like a recordings folder not in a build or worktree".

Always do:
- Name one recordings folder, outside the repo and every worktree, in `.claude/layout.json`: `"recordings": "~/<project>-captures"` (an absolute path).
- Write every recording, capture, oracle run and emulator run that a gate reads there, shared by every worktree.
- Point gates, briefs and records at that folder.

Never do:
- Keep a recording in `out/scratch`, a build folder or a worktree, even "for now".
- Remove anything in the recordings folder in a clean-up.

## Check
The `recordings-guard` hook refuses a capture written into a scratch or build folder, and a brief or record pointing into a worktree's. It judges the file, never a folder's name: audio, state, run and trace files are recordings, code and anything git holds are not. `doctor` is red for a record variable pointing inside `.claude/worktrees`.
