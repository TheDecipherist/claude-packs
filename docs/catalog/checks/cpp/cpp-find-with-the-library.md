<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-find-with-the-library

`cpp-find-with-the-library`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-find-with-the-library.json)

A search loop over a list, compared on one member, is short enough to be copied everywhere, and every copy treats a miss its own way. std::ranges::find with a projection says it in one call; a search used twice is one named function.

The rule it holds: [cpp-find-with-the-library](../../rules/cpp/cpp-find-with-the-library.md).

, leaving out `**/build/**`.

## The pattern

Flags ``.

```
for\s*\(\s*(?:const\s+)?auto\s*&&?\s*(\w+)\s*:\s*[^;{}\n]+\)\s*\{?\s*if\s*\(\s*\1\s*(?:\.|->)\s*\w+\s*==[^\n]*\)\s*(?:\{[^{}]{0,200}?)?\b(?:return|break)\b
```

## Refused

```
for (const auto& c : shown().controls) if (c.id == id) return &c;
```

## Passes

```
const auto it = std::ranges::find (controls, id, &Control::id);
for (const auto& c : controls) total += c.width;
for (const auto& c : controls) if (c.width > limit) wide.push_back (c);
for (const auto& target : targets) if (target.kind == none) continue;
```
