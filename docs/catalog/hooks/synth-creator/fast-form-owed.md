<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# fast-form-owed

`fast-form-owed`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/fast-form-owed.mts)

Sends a turn back once when a run past five minutes, or a measurement over unchanged inputs, has no bug entry naming its fast form or cache key

fast-form-owed (Stop; KWB-644, KWB-645): a turn ends only when every call that ran past five minutes, and every measurement run again over unchanged inputs, is named in a bug entry with its fast form or its cache key. time-guard and `governed` keep the rows (lib/slow-calls.mts). It never loops: after one send-back the next end of the same turn passes. node fast-form-owed.mjs --selftest

## When it runs

- Stop
