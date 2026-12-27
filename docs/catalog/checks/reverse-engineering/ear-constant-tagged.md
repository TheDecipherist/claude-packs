<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ear-constant-tagged

`ear-constant-tagged`, a lesson check of the `reverse-engineering` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/reverse-engineering/checks/ear-constant-tagged.json)

A value tuned by ear with no tag leaves the ledger unaware of a debt.

The rule it holds: [every-law-has-a-source](../../rules/reverse-engineering/every-law-has-a-source.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags `i`.

```
(?:\/\/|#)(?![^\n]*\[EAR\])[^\n]*\b(?:by ear|sounds? (?:right|good|fine|about right)|eyeballed)\b
```

## Refused

```
kDrive = 1.7f; // sounds right
```

## Passes

```
kDrive = 1.7f; // [EAR] ledger row 12: tuned by ear
```
