<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# preset-not-default-envelope

`preset-not-default-envelope`, a lesson check of the `sound-design` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/sound-design/checks/preset-not-default-envelope.json)

A preset that never sets its amp envelope plays the toolkit's default one, the 'default left in' finding of the patch research (34 % of plugin bells): every such patch has the same attack and release whatever its kind. Written for the house's text patches, where a key left at its default is not written; an engine that owns its envelope (organ, piano, tine, reed, the bass engine) is left out. Measured on the house banks: 0 of 2,086 Tabula presets after reading the 66 first hits (organs, pianos and per-slot envelopes, all correct).

The rule it holds: [presets-are-named-and-neutral](../../rules/sound-design/presets-are-named-and-neutral.md).

It reads `**/*.tabula`, leaving out `**/build/**`, `**/out/**`, `**/node_modules/**`, `**/_deps/**`, `**/INIT*`, `**/init*`.

## The pattern

Flags `m`.

```
^\[params\]\n(?:(?!aenv_|osc\d\.ampenv\.|\[|osc\d_type=osc\.type\.(?:firewheel|piano|firetine|firekeys|firebass)\b)[^\n]*\n)*(?:\[|(?![\s\S]))
```

## Refused

```
name=P001  SLOW TIDE
category=cat.pad
[params]
osc1_on=on
osc1_type=osc.type.analog
[rows]
```

## Passes

```
name=P001  SLOW TIDE
category=cat.pad
[params]
osc1_on=on
osc1_type=osc.type.analog
aenv_attack=0.5
aenv_release1=1.5
[rows]
```
