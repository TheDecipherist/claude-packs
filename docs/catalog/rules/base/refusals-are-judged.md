<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every refusal is judged: right or wrong, with why

`refusals-are-judged`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/refusals-are-judged.md)

A project cannot tell which hooks earn their place from what people complained about. Bug logs recorded a handful of one hook's false refusals; it had refused 89 times.

Always do:
- Mark a refusal you met, once you know: `node .claude/tools/kit.mjs logs mark <id> right|wrong "<why>"`. `logs refusals --open` lists them.
- Mark it wrong when correct work was refused, and report the hook.
- Read `logs` before changing or retiring a hook.
- Treat a crash as its own thing: it refused nothing, so it has no verdict. `logs crashes` lists them, and `logs clear <hook>|all fixed|superseded "<why>"` clears them, for doctor, once they are.

Never do:
- Delete or edit a log. Logs rotate and `.claude/logs/` keeps them all; after 14 days a rotated one moves to `.claude/logs/archive/<month>/` gzipped, where `logs` still reads it and `gzip -cd` shows it. Only a person deletes an archive.
- Mark a refusal right or wrong without reading what it refused.
