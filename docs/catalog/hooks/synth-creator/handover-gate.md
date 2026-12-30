<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# handover-gate

`handover-gate`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/handover-gate.mts)

Sends back a reply that tells the user a plug-in build is ready to test with no green `handover` report at HEAD

handover-gate: the user is told a build is ready to test only with a fresh handover report (KWB-624: builds were handed over stale, unsigned, or without the firmware path, and the user found it). A Stop hook for a plug-in project (layout.json "handover" or guards.instrument): a reply that hands a build over is sent back unless .claude/state/handover.json is green at HEAD. node handover-gate.mjs --selftest

## When it runs

- Stop
