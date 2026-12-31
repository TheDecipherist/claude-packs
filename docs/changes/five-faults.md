## Fixed
- synth-creator, time-guard: an agent resumed after its finish row keeps its worktree claim, so another agent writing there is told (KWB-655).
- synth-creator, time-guard: looks such as `ls | xargs -n1 basename`, `date` and a `for` loop over `diff` claim no worktree, so its own agent is no longer told it is used by another (KWB-656).
- synth-creator, fault-logged: an entry a script wrote in any of the project's worktrees this turn counts (KWB-657).
- base, template-law: the last lines of one function followed by the next function's usual opening are no copy (KWB-659).
## Changed
- the kit's ship gate takes its share from the load governor before its tests start (KWB-658).
