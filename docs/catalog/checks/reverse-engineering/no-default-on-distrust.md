<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-default-on-distrust

`no-default-on-distrust`, a lesson check of the `reverse-engineering` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/reverse-engineering/checks/no-default-on-distrust.json)

Falling back to a default for a value you distrust loads the wrong sound with no error: 272 of 625 presets did. Report it.

The rule it holds: [account-every-term](../../rules/reverse-engineering/account-every-term.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags `i`.

```
if\s*\(\s*!\s*\w*(?:trusted|valid|decoded)\w*\s*\)[^;\n]*=\s*[^;\n]*default
```

## Refused

```
if (! trusted) v = algo.defaults();
```

## Passes

```
if (! trusted) report.add (name);
```
