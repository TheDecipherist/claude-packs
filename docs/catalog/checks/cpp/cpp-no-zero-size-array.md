<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-no-zero-size-array

`cpp-no-zero-size-array`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-no-zero-size-array.json)

GCC allows an empty array as an extension, and MSVC refuses it, so the build breaks on Windows only.

The rule it holds: [cpp-builds-everywhere](../../rules/cpp/cpp-builds-everywhere.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
\w+\s+\w+\s*\[\s*\]\s*=\s*\{\s*\}\s*;
```

## Refused

```
inline constexpr Preset kFactory[] = {};
```

## Passes

```
inline constexpr Preset kFactory[] = { Preset {} };
```
