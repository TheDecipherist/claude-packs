<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# skill-first

`skill-first`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/skill-first.mts)

Refuses a read of a schematic, a service manual, a data sheet or a design reference until its skill is loaded, where that skill is installed

PreToolUse (Read, Bash): some sources are read only through their skill. A schematic, a service manual or a data sheet is read through read-a-circuit-diagram (1.3.0: a service page was rendered small and its figures reported as facts, the skill unloaded), and a design reference, a mock-up or a reference picture, through analyse-reference-look (1.3.1: two pages of a plugin's editor were built from mock-ups by eye, and landed far plainer than them, with that skill installed and unused). A Read of such a file, or a shell command that renders or reads one, is refused until the session's transcript shows the row's skill loaded: a Skill call, or a Read of its SKILL.md. A row applies only where its skill is installed (`.claude/skills/<skill>/SKILL.md` in the project the file is in, or the session's own project for a file outside every project). A project adds its own rows in layout.json `"guards": { "skillFirst": [{ "skill": "<name>", "sources": ["<glob>"], "what": "<words>" }] }`, and still names more circuit material in `"circuitSkill": { "sources": [...] }`. `--selftest` proves it. A judge on the hook contract (W4): it writes nothing. It once kept a marker in the temp folder once a skill was found, to save reading a long transcript again; a judge writes no state, and the transcript is read only when a source file was named, so the marker is gone (W4 report).

## When it runs

- PreToolUse, on `Read|Bash`
