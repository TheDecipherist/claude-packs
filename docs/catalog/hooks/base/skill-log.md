<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# skill-log

`skill-log`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/skill-log.mts)

Writes one line per skill used to `.claude/logs/skills.jsonl`, for `logs skills`; refuses nothing

skill-log: one line per skill used, in .claude/logs/skills.jsonl: { t, session, branch, skill, via }. A skill is used when Claude calls the Skill tool (via: tool) or the user's prompt starts with /name and the project has that skill (via: prompt). A recorder on the hook contract: it refuses nothing.

## When it runs

- UserPromptSubmit
- PostToolUse, on `Skill`
