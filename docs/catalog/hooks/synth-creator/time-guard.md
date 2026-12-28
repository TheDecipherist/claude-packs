<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# time-guard

`time-guard`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/time-guard.mts)

time-guard: nothing is slow without someone being told (after a night of two-hour panel exports that every agent, and the session watching them, took for normal).

PreToolUse + PostToolUse on every tool, for the session and every agent it starts. After a call it tells the caller (exit 2 on PostToolUse: the call has run, nothing is blocked, the words reach the agent) when: 1. THE CALL ITSELF TOOK LONG: more than SLOW_CALL_MIN minutes (a question to the user never counts); 2. SOMETHING ON THE MACHINE IS SLOW (looked at once a minute at most): a panel export older than EXPORT_MIN, more than CHROME_MAX headless Chromes or one older than CHROME_MIN, whoever started them; and, among the processes this session started (lib/own-processes.mts, KWB-87: unattended sessions were told to kill the runners that started them), a build older than BUILD_MIN, a ctest run older than CTEST_MIN, a probe older than PROBE_MIN (guards.time.probePattern says what a probe is), a wait loop older than WAIT_LOOP_MIN. Another session's processes are its own guard's to judge; 3. AN AGENT'S WORKTREE HAS NOT MOVED: work unsaved for SAVE_MIN, no commit for QUIET_MIN, or two agents in one; 4. THE CONTROLLER (the session in the main checkout, never one working inside a worktree: KWB-87) sees every worktree holding work unsaved for long, every SCAN_MIN minutes; 5. THE DISK IS FILLING: free space under the floor, with the largest out/ and build/ folders (lib/time-disk.mts, KWB-551); and before a call it REFUSES a wait that can never end: `until ! pgrep -f "<words>"`, whose pgrep finds the loop's own command line (a heredoc body is text, not a loop). A finding is said again only after REPEAT_MIN minutes. Project values: .claude/layout.json "guards": { "time": { "probePattern", "saveCommand" }, "disk": { "floorGb" } }. node time-guard.mjs --selftest   (lib/time-guard-selftest.mts) On the hook contract (typescript order W4): the project, the environment, the session's pid and the time come from the event's context. A judge: what it remembers is kept in the caller's temp folder, never in the project, and its scan of every worktree runs detached as before (lib/time-state.mts; findings in lib/time-findings.mts).

## When it runs

- PreToolUse, on `*`
- PostToolUse, on `*`
