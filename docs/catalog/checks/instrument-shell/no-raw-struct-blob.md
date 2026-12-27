<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-raw-struct-blob

`no-raw-struct-blob`, a lesson check of the `instrument-shell` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/instrument-shell/checks/no-raw-struct-blob.json)

A raw struct in a blob ties a session to one layout: change a field, and every saved session loads as defaults.

The rule it holds: [session-blob-append-only](../../rules/instrument-shell/session-blob-append-only.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
\.append\s*\(\s*&\w+\s*,\s*sizeof\b
```

## Refused

```
sm.append (&s, sizeof (State));
```

## Passes

```
writeBlob (sm, s);
```
