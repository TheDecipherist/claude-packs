<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# position-not-integrated

`position-not-integrated`, a lesson check of the `midi` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/midi/checks/position-not-integrated.json)

A position added up from tempo is wrong for ever after a locate. Derive it from the host.

The rule it holds: [measure-the-clock-in-audio](../../rules/midi/measure-the-clock-in-audio.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`, `**/*Clock*`, `**/*clock*`, `**/tests/**`, `**/test/**`, `**/*_test.*`, `**/*Test.*`.

## The pattern

Flags ``.

```
\b\w*(?:[pP]os|[pP]pq|[bB]eat)\w*\s*\+=[^;\n]*(?:bpm|[tT]empo)
```

## Refused

```
posBeats += n * bpm / (60.0 * sr);
```

## Passes

```
posBeats = clock.blockStartPpq();
```
