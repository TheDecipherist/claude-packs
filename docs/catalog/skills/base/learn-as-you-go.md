<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# learn-as-you-go

`learn-as-you-go`, a skill of the `base` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/base/skills/learn-as-you-go/SKILL.md)

> Use when a bug or fault was just logged and the hook says it looks like a repeat of an earlier entry, when a mistake repeats, or before closing a bug that needs a prevention.

The bug index holds the bugs, fixes and lessons of the house's projects and the kit's own log, each with its prevention. `learn-as-you-go` (the hook) says an entry looks like a repeat; this skill decides what to do about it.

Always do:
1. Read the match: `node .claude/tools/bug-index.mjs query "<the entry's words>"` lists the earlier entries with their prevention. Open the earlier entry and read its cause; a shared word is not a shared fault.
2. Take the match's prevention:
   - `kit: <id> @ <commit>`: the kit holds the fix. If the installed kit is older than the commit, update it on a branch (`npx --no-install @thedecipherist/claude-packs update`, commit `.claude/` by name); do not apply the fix again by hand. If the kit has it and the fault happened anyway, that is the new lesson: why did the hook not fire?
   - `project: <path>`: another project holds it. Read it; if this project needs it too, ask whether it belongs in the kit.
   - `none: <why>` or `open`: nothing holds it. Go on to 3.
3. Decide the form of the prevention:
   - a **lesson check** (regex): the fault is a pattern in text a regex reads reliably (`add-lesson-check`);
   - a **hook**: it needs the command, the tool call or state at the moment it happens, to refuse or to say something (`ends-by-itself`);
   - a **rule**: a law of method no tool can read; pair it with a hook or check, since a rule alone stays open;
   - a **skill**: a procedure that needs judgement, steps in order;
   - a **tool**: a mechanical step done by script (`second-time-is-a-tool`).
4. Decide the scope. Kit: it would recur in another build (another project of the same configuration, a tool every project uses, a hook's own gap); make it through the kit's own process (a branch from origin/main, the fault logged as a KWB row first, its selftest seen red, the changed-tests gate, landed), and bring it here with `update`. Project only: it is this project's own data, tool or path; keep it in the project and write its path.
5. Close the entry with `Prevention: kit: <id> @ <commit>`, `project: <path>` or `none: <why>`.

Never do:
- Write a new check, rule or hook for a fault the kit already prevents: update the kit.
- Put a lesson only in a memory or a note: a lesson without a check, hook, rule, skill or tool is a note, not a fix.
- Pick the kit as the scope for a fault of one project's own file or tool, or the project for one that would recur.

## Output
State the earlier entry, its prevention, the form and scope chosen, and the `Prevention:` line the entry now carries.
