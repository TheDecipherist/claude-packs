<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# refusal-watch

`refusal-watch`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/refusal-watch.mts)

Once a session says which mistake was refused 3 or more times in 7 days and what fix it calls for, which hooks were judged wrong with no log entry, and how many refusals wait for a verdict, with the command that marks them

refusal-watch (SessionStart; KWB-607): learn-as-you-go reads only the bug logs, so a refusal met a hundred times never became a fix, and a hook judged wrong never became a KWB. Once a session it says which mistakes repeat, which wrong hooks no log entry names, and how many refusals wait for a verdict. It refuses nothing; lib/refusal-index reads only what is new. node refusal-watch.mjs --selftest

## When it runs

- SessionStart
