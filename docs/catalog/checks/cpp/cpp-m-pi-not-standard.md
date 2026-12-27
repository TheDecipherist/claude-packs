<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-m-pi-not-standard

`cpp-m-pi-not-standard`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-m-pi-not-standard.json)

M_PI is not standard C++: MSVC hides it, and the missing name cascades into strange errors. std::numbers has it.

The rule it holds: [cpp-builds-everywhere](../../rules/cpp/cpp-builds-everywhere.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
\bM_(?:PI|PI_2|PI_4|E|SQRT2|LN2)\b
```

## Refused

```
const double w = 2.0 * M_PI * f;
```

## Passes

```
const double w = 2.0 * std::numbers::pi * f;
```
