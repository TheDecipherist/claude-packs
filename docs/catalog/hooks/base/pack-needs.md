<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# pack-needs

`pack-needs`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/pack-needs.mts)

Says which pack the project's files call for and it lacks, and which installed gate has no first report; never refuses

pack-needs: a project is told which pack its own files call for, instead of working without its laws until someone notices (a synth was set up by a hand-picked list and ran with none of its gates, KWB-613). It says, never refuses. At a session's start: each pack the tree calls for, and each installed gate with no first report. Before a write: a pack the new path calls for, once a session. On a prompt: a pack its words name, as a question for the user. `kit.mjs decline <pack> "<why>"` ends it for that pack. node pack-needs.mjs --selftest

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit`
- UserPromptSubmit
- SessionStart
