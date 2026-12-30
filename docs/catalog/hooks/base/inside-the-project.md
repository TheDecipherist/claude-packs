<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# inside-the-project

`inside-the-project`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/inside-the-project.mts)

Refuses work for the project done outside it: a worktree added or moved beside the project, and any write, `cd` or `git -C` into a checkout of the same repo kept outside it, where no other hook can see

PreToolUse (Write, Edit, MultiEdit, NotebookEdit, Bash): work for a project happens inside that project, always. Every other hook judges only paths inside the project and lets a command that leaves it pass, so a checkout of this repo kept beside the project (a worktree made with `git worktree add ../x`, or a clone of the same origin) is outside the kit: no law reaches anything written there (KWB-103: a run made ../vsynthgt-W3 and ../vsynthgt-W2 and worked unjudged for hours). This hook refuses: - `git worktree add` or `git worktree move` to a path outside the project; - a write into a checkout of this repo that lies outside the project; - a `cd`, `pushd`, `git -C`, `make -C`, `ninja -C` or `cmake --build` into one. It also refuses a command that would delete or empty the base worktree or a kept build folder, unless the user asked for it that turn (KWB-586, lib/delete-guard.mts), and names an idle built worktree when a new one is asked for (KWB-585, lib/worktree-advice.mts). A sibling project (another repo) is never judged here: editing other projects from one session stays allowed. A judge on the hook contract (W4): the project, the folder and HOME come from `ctx`; it writes nothing.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
- PreToolUse, on `Agent|Task`
