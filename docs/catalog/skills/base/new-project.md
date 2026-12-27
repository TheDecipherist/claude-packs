<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# new-project

`new-project`, a skill of the `base` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/base/skills/new-project/SKILL.md)

> Use when starting a new project, when the kit has just been added to a repo, or when code needs a folder the layout does not have.

A file can only be judged where the layout knows it. `folder-law` keeps new source inside the layout from the first write, and the rules for each language follow it there.

Always do:
0. To start a project that does not exist yet from an agent session, run `node .claude/tools/start-project.mjs <name> [--sources <dir>]` in the current project: it makes `<name>` beside it, a git repo with a `.gitignore`, moves the sources folder into `sources/`, and installs the newest published kit (`--packs a,b` or `--like <project>` names the packs, `--no-kit` skips it). `stay-inside` refuses every other write to a folder that is no project yet.
1. For a new project, run `new <name>`: the house files, a git repo on a work branch, and the kit installed. Name its kind with `--config <name>`; `configs` lists them.
2. For a repo with code in it, run `suggest`, then `init --auto`. The install adds the top-level folders your source is in to `.claude/layout.json`, and says which.
3. Read the install's last lines, then run `doctor --strict`. It fails on a source file no rule covers and a rule that matches nothing. Fix those now, while they are few.
4. Decide where each kind of thing goes before the first file of that kind, and write it in `.claude/layout.json`: `folders` for where, `kinds` for what goes there.
5. When code needs a new folder, add it to `layout.json` first, then run `update`, then write the file. `folder-law` refuses it the other way round.
6. In a project that keeps code in several folders, run `survey` and give Claude the prompt, so the layout is fitted to the real tree.
7. Run `latest-versions` for the whole stack before the first build file is written.

Never do:
- Copy another project's folder to start one: start from `new <name>`.
- Write source first and sort the folders out later: a file outside the layout gets no folder law, and a project that grows that way has to be moved.
- Put a new kind of code in an unrelated folder because that one is allowed.
- Add a broad folder like `.` or `**` to the layout to make a refusal go away.
