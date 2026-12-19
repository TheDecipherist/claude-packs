---
# hook: ends-by-itself.mjs
---
# A command that does not end by itself carries a timer

A command that never exits never sends its "ended" notice. An agent converting manuals started `tail -n +1 -f <file>.docling.log` as a background job and waited for it to finish; `tail -f` follows forever, so the session waited about two hours until the lead killed it (KWB-447).

<constraints>
Always do:
- Put a timer on a command that follows or serves until it is stopped: `timeout 600 tail -f <file>` (`gtimeout` on a Mac without coreutils' own name), whether it runs in the foreground or as a background job.
- Wait for the job that writes a log to end, then read the log, rather than following it.
- Use the end a tool gives itself where it has one: `tail --pid=N -f`, `ping -c N`, `watch -g`, a test runner's run mode (`vitest run`, `jest` with no `--watch`).
- Start a dev server or a watch mode (`npm run dev`, `vite`, `nodemon`, `tsc --watch`, `cargo watch`) under `timeout` too, and stop reading its output when its timer ends.

Never do:
- Start `tail -f`, `tail -F`, `journalctl -f`, `docker logs -f`, `kubectl logs -f`, `watch`, `yes`, `ping` with no count, `less +F` or `sleep infinity` with no timer.
- Wait for the completion notice of a job that has no end of its own.
- Take a `cd` out of the project, or a background run, as a way past the check: `ends-by-itself` judges the command wherever it runs.
</constraints>
