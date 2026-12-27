<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-locale-change

`no-locale-change`, a lesson check of the `audio-core` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/audio-core/checks/no-locale-change.json)

A plugin must never change the process locale; it breaks number formatting in the host. Querying it with nullptr is fine.

The rule it holds: [params-and-state-thread-safe](../../rules/audio-core/params-and-state-thread-safe.md).

## The pattern

Flags ``.

```
\bsetlocale\s*\(\s*LC_\w+\s*,\s*(?!nullptr\b|NULL\b|0\s*\))[^\s)]|std::locale::global\s*\(
```

## Refused

```
setlocale (LC_ALL, "C");
```

## Passes

```
auto* current = setlocale (LC_ALL, nullptr);
```
