## Fixed
- reverse-engineering, recordings-guard: a recording is judged by the file, not by a word in its folder's path, so copying tracked code (a test oracle's modules) into a scratch folder passes; audio, state, run and trace files are still refused (KWB-651).
- synth-creator, time-guard: a worktree is known by its absolute path, so another repository's worktree of the same name is no longer refused as used by another agent (KWB-652).
