## Fixed
- base, the shell reader: a process substitution `<( )` or `>( )` runs its own command and the outer command's words go on after it, so build-guard no longer refuses `diff <(grep ...) build/x.txt`, and now sees a build program run inside one (KWB-653).
- synth-creator, time-guard: a `cd` into a worktree followed only by looks (`git reflog`, `git rev-list`, `ps`, `sed -n`, the governor's question and others) claims nothing, so the worktree's own agent is no longer told it is used by another (KWB-654).
