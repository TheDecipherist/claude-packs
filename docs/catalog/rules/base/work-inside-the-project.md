<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Work for a project happens inside that project, always

`work-inside-the-project`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/work-inside-the-project.md)

The kit's hooks judge only what is inside the project. A checkout kept beside it is outside the kit: no law reaches anything written there. One run made two worktrees beside its project and worked there for hours, judged by nothing (KWB-103).

Always do:
- Make every worktree inside the project, under `.claude/worktrees/<name>`: `node .claude/tools/kit.mjs worktree add <name> --branch <branch> --from origin/<trunk>`, which also links each look's git-ignored reference picture to the main checkout's copy (KWB-412); a worktree made with plain `git worktree add` gets them with `kit.mjs worktree link <name>`. Never copy a reference between worktrees by hand.
- Brief every agent with a path inside the project, and nowhere else.
- Reuse a built build folder: `kit.mjs worktree add` switches an idle built worktree to the new branch (`--fresh` only when a new one is needed); a fresh worktree's first build is the slow path. A build folder the next build would reuse is not "pure cache": the base worktree and the reuse pool are never deleted without the user's own words (KWB-586).
- Put scratch files, logs and probe scripts in the project's git-ignored `out/scratch/` from the first write, never in the session scratchpad or temporary folder the harness names: `stay-inside` refuses the write and a tool call is spent finding that out (KWB-511, four times in one afternoon).
- Keep a tool's own folder that cannot live under `.claude` (a Ghidra project) inside the project too, in an ignored build folder such as `out/`.

Never do:
- Add or move a worktree beside the project (`../<repo>-<topic>`), or clone the project's own repo next to it to work in.
- Write, `cd`, `git -C` or build into a checkout of this repo that lies outside the project. `inside-the-project` refuses each.
