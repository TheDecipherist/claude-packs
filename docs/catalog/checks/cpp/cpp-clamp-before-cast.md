<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-clamp-before-cast

`cpp-clamp-before-cast`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-clamp-before-cast.json)

Casting a NaN or an out-of-range float to an integer is undefined, so a clamp after the cast comes too late. Clamp the float, then cast, and check a computed value is finite first.

The rule it holds: [cpp-numbers-and-casts](../../rules/cpp/cpp-numbers-and-casts.md).

, leaving out `**/build/**`.

## The pattern

Flags ``.

```
std::(?:clamp|min|max)(?:<\w+>)?\s*\(\s*(?:-?[\w.]+\s*,\s*)?(?:(?:int|long|int\d+_t|size_t)\s*\(|static_cast<\s*(?:int|long|std::int\d+_t|int\d+_t|std::size_t|size_t)\s*>\s*\()(?!\s*std::l+r(?:ound|int)\b)(?=[^;\n]*(?:\d\.\d|std::(?:floor|ceil|round|trunc|log|log2|log10|sqrt|pow|exp)\b|float\s*\(|double\s*\(|/))
```

## Refused

```
const int steps = std::clamp (int (dist / 0.25f), 8, 240);
```

## Passes

```
const int steps = int (std::clamp (dist / 0.25f, 8.0f, 240.0f));
std::clamp (int (std::lround (x)), 0, 4);
std::max (0, int (list.size()) - 1);
```
