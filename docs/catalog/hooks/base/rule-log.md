<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rule-log

`rule-log`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/rule-log.mts)

Writes one line per rule file loaded into the context to `.claude/logs/rules.jsonl`, for `logs rules`; refuses nothing

rule-log: one line per rule file loaded into the context, in .claude/logs/rules.jsonl: { t, session, branch, rule, file, why, globs?, trigger? }. Claude Code's InstructionsLoaded event carries every load of a CLAUDE.md or .claude/rules/*.md file: why is its load_reason (session_start: at launch; path_glob_match: its `paths:` matched a file Claude touched, named in trigger; nested_traversal, include, compact). Only a file under a .claude/rules/ folder is a rule. A recorder on the hook contract: it refuses nothing.

## When it runs

- InstructionsLoaded
