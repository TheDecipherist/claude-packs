<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# An unattended run takes the recommended choice and records it

`unattended-runs`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/unattended-runs.md)

Where a brief says the user is away, nobody is there to ask. The rule to stop and report, and the rule to ask before a new folder, are for when someone is there.

Always do:
- Keep every law: an unattended run takes the recommended choice, never a way around a hook.
- Write each choice, and why, in the project's decisions file as it is made, so the user can overturn it.
- Report a hook that blocks correct work as you would with someone there: log it, mark the refusal, and fix it where the fix belongs.
- Stop only for what cannot be undone or leaves the project: publishing, deleting what you did not make, spending money, writing to a repo that is a third party's or published. Say so in the brief or the run's report when a stop is of this kind.
- Treat the house's own repos as inside the run's reach: the reference library and each repo a project's `guards.git.linked` names. Fix there on a branch, with its tests green, land it and record it; a branch is undone by a revert like any other. A core fix goes to the library (`house-tools-live-in-the-library`) and lands there, never waits for the owner.
- Take each held decision's recommended option and record it as "chosen by the owner's standing word" where the project's CLAUDE.md or decisions file gives that word (for example "every d-n takes its recommended option"); the owner may overturn it. What stays the owner's under any standing word: publishing, spending money, deleting what the run did not make, a hardware unit's stored memory, and the look stop (taste).
- Never wait on your own long run in its working tree: move the next job to a second worktree at once, and keep the agents at the project's cap while it runs. Free slots with ready work (open bugs, steps, a decision with a recommendation) are a reason to brief an agent now. The governor's "agents: N more" is only the cores divided by the agent share and advisory; the start hook is the real limit, and "wait" is no reason to leave a slot idle.
- Draw what the reference picture shows. Where the source (a firmware, a manual) asks for something the picture does not show, draw the picture's version, list the difference as a waiver in the look report, and leave it for the user's stop (KWB-394).
- Leave a branch that changed a drawn page pushed and waiting for the user's stop, and say so in the run's report: `look-gate` refuses its landing until the user signs.

Never do:
- Wait for an answer that cannot come, or end a run with work left that you could have done, or leave a free slot idle while a step is ready.
- Take a brief's silence as permission to skip a gate.
- Take a change to how a page looks (a name, a tab, a control the picture lacks, a shape or a colour) as a recommended choice: taste is the user's, and the picture is their answer until they say otherwise.
