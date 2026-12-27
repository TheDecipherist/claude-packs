<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# idle-wake

`idle-wake`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/idle-wake.mts)

idle-wake: a proposed next step is started when the user has gone quiet ("If I havent said anything for 15min I am probably in bed. And unless there is no logical reason for you to not start the next thing ... then you obviously should start"; later: "maybe you also need to check memory at this time?").

A Stop hook with `asyncRewake`: it runs in the background after the main session ends ANY turn, so the turn ends and The user can type. It watches the session's transcript; anything written to it (the user typing, an agent reporting, the session working) ends the watch quietly. After WAIT_MIN minutes of silence it exits 2, which wakes the session with the message below and EVERY ASK the user made in the last day, word for word (user-asks.mts). A turn that ends with the words NOTHING OPEN starts no watch, so a finished night does not wake itself every 15 minutes. node idle-wake.mjs --selftest On the hook contract (typescript order W4): `hook(event, ctx)` waits and returns its Verdict, and the import does nothing (it once ran at the top level). It keeps its own settings entry (asyncRewake: it never runs inside the runner).

## When it runs

- Stop
