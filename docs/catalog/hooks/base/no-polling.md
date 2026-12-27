<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-polling

`no-polling`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/no-polling.mts)

Refuses a `while` or `until` loop that sleeps and a sleep over 5 seconds: a long job runs in the background with its output in a file in the project

no-polling (PreToolUse, Bash; KWB-204): waiting in a sleep loop is refused in every project. The law is base's (long-work-in-the-background, work-inside-the-project); the refusal lived only in one configuration's build guard, so the kit's own install refused nothing, and two agents waited on their tests in `until ...; do sleep N; done` loops writing to /tmp. Refused: a while/until loop that sleeps, a sleep over 5 seconds (`tail -f` is ends-by-itself's since KWB-447, where a timer allows it). Allowed: `sleep 2`, a loop with no sleep, and text that only mentions them (a quoted string, a heredoc body).

## When it runs

- PreToolUse, on `Bash`
