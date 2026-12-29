---
name: claude-packs-publish
description: Use the moment any addition or change to claude-packs (the kit: a hook, rule, check, skill, tool, pack or script) is committed, from any project, before the turn ends: every kit change ends merged to main, version bumped, pushed to GitHub and published to npm by `npm run ship`.
---

# Every kit change ships: merged, bumped, pushed, published (one job: npm and GitHub carry what main has)

The user's decision (2026-12-19): every kit change is merged to main, its version incremented, pushed to GitHub and published to npm; this is the standing yes to publish the kit after each change.

<constraints>
Always do:
1. Make the change in a worktree of claude-packs (`.claude/worktrees/<topic>` in the kit, branch `work/<version>-<topic>` from the fetched `origin/main`), under the kit's own CLAUDE.md: the fault logged as a KWB before the fix, each new test seen red then green, and what a user of the kit gets written in `docs/changes/<topic>.md` (headings Added, Changed, Fixed, Optimized, Removed; one line each, the pack, the item, the KWB number).
2. End it with `npm run ship` from that worktree (`--dry-run` first if unsure): it merges origin/main in, bumps the version, writes the CHANGELOG entry from that file (it refuses a branch with none) and the counts, gates, lands main, pushes, tags, makes the GitHub release and publishes to npm. A stopped ship is finished by running it again.
3. Prove it: `git ls-remote` shows main and the tag on GitHub, and `npm view @thedecipherist/claude-packs version` shows the new version; say both in the report.
4. Bring the new kit into the projects that use it: `npm run ship` does this as its last step, after the publish is proved: for each sibling project of the kit whose installed kit is older, `node .claude/tools/kit.mjs update` on a new branch `work/kit-<version>` in a worktree inside that project, `.claude/` and CLAUDE.md committed by name, the branch pushed, and a line per project (updated on its branch, or skipped and why). `--no-projects` skips it. Landing stays that project's own rule: land each updated branch as that project's rules say.
5. Read every token by name from ~/.env at the moment of the call, never its value.

Never do:
- End a turn with kit work on a branch, main ahead of npm, or a version bumped and not published.
- Ship around a red gate: fix what is red (logged first), then ship.
- Work in the kit's main checkout while another session holds it, or take the kit lock from a live lease.
- Make a repository public on this skill's say: that still needs the user's yes.
</constraints>
