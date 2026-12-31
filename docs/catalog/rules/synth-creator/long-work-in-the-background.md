<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Long work runs in the background, and a warning about time is acted on

`long-work-in-the-background`, a rule of the `synth-creator` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/synth-creator/rules/long-work-in-the-background.md)

Always do:
- Start anything over about two minutes as a background job with its output in a file; you are told when it ends. Do other work meanwhile: never in the working tree the run is using (no rebuild under a running gate), but in a second worktree, with the free agent slots filled by the ready steps (KWB-488).
- When `time-guard` says something is slow, look at it now: find what is running, say so, and stop it if it is not needed.
- Commit an agent's work when `time-guard` says it has gone unsaved.
- Give every shell-out to a browser or renderer a deadline, and check the artefact it should have made before believing its error.
- Log every call that ran past five minutes in a bug entry that names the id `time-guard` gives it, with its fast form; and cache a measurement by a key of its inputs, never run it again over unchanged ones (`fast-form-owed` asks at the turn's end).
- After each batch, list the calls that ran past five minutes, group them by kind and fix the cause (a test with no fast form, a cache that misses, a build of too much), not the one case.

Never do:
- Wait in a `sleep`, `until` or `pgrep` loop, or poll a job's output file.
- Sit idle, or hold a ready fix or a finished agent's merge, for the length of your own run: take the next job to a second worktree.
- Start a second copy of a job that is still running, or start it again without reading why the first one ended.
- Treat a slow job as normal because the last one was slow too.
