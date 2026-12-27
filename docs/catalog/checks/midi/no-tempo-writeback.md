<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-tempo-writeback

`no-tempo-writeback`, a lesson check of the `midi` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/midi/checks/no-tempo-writeback.json)

Writing the resolved tempo into the unit's own BPM field makes internal sync quietly follow the host, and every external test still passes.

The rule it holds: [measure-the-clock-in-audio](../../rules/midi/measure-the-clock-in-audio.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
\b\w*[bB]pm\w*\s*(?:\.|->)\s*store\s*\(\s*(?:\w*[tT]empo\w*|resolved\w*|host\w*|pos\w*\s*(?:\.|->))
```

## Refused

```
bpm.store (tempo);
```

## Passes

```
resolveTempo (bpm.load(), transport);
```
