<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# kit-fresh

`kit-fresh`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/kit-fresh.mts)

Says when the project runs a kit older than npm's, with the update command, and holds a run with nobody there until it is updated; in the kit's own repo, names newer work and refuses a commit until it is merged; offline, says what it could not check

kit-fresh (SessionStart; PreToolUse Bash on a commit in the kit's own repo; run.sh before every session; KWB-156): a session never starts work on an outdated kit. One session started on a kit clone at 1.5.13 while the work was at 1.9.0, and nothing said so. In a project: the installed kit (.claude/claude-packs.lock.json "kit") against npm's newest (`npm view`, asked at most once a day, the answer kept in the user's cache folder). Older is said, with the update command. With nobody there (CLAUDE_PACKS_UNATTENDED), the session does not start: `--check` exits 2 and run.sh stops before the session. In the kit's own repo: `git fetch`, then the checkout against origin/main and every origin/work/<version>-* newer than its own version. Newer work is named at SessionStart, and a commit here is refused until it is switched to or merged. In a session started in a worktree whose .claude lags the trunk's: said, with the merge command (KWB-637). Offline or not reachable: what could not be checked is said, and nothing is blocked. node kit-fresh.mjs              the hook (the event on stdin) node kit-fresh.mjs --check      for run.sh: says what is outdated, exits 2 when the session must not start node kit-fresh.mjs --selftest A judge on the hook contract (W4): it writes no file of the project. Its notice at SessionStart is `say`; its look is kept in two places outside the project, npm's answer for a day (the user's cache folder) and the fetch of origin (.git).

## When it runs

- PreToolUse, on `Bash`
- SessionStart
