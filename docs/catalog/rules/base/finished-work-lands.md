<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Finished work lands: a finished branch is merged into the trunk and pushed

`finished-work-lands`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/finished-work-lands.md)

Always do:
- When a work branch's "done when" is measured and the tests its changes reach are green, picked against the trunk, land it in the same turn with the `land-branch` skill. The trunk is always up to date.
- Land stacked branches in order, or land the top one when it holds them all.
- Say what landed, and the commit the remote now has.

Never do:
- Leave finished work on a branch waiting for someone to ask.
- Land work that is unfinished, or has a red test. A branch that cannot land yet says why.
- Ask before pushing a work branch: a work branch always pushes, from its first commit, with no yes needed. Where `guards.git.pushNeedsYes` is set, every push waits for the owner's yes: land locally and say what is ready to push (KWB-157).
- Land on the trunk over a project's own law: only the trunk can need a yes. Where its CLAUDE.md says so, ask once, with the branch pushed and ready.
