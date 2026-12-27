<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# world-no-unordered

`world-no-unordered`, a lesson check of the `stellix` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/stellix/checks/world-no-unordered.json)

Hash-container iteration order differs between libc++ and the MSVC STL; the world must be ordered by stable ID to replay identically on every platform.

The rule it holds: [world-fp-determinism](../../rules/stellix/world-fp-determinism.md).

## The pattern

Flags ``.

```
\bstd::unordered_(map|set|multimap|multiset)\b
```

## Refused

```
std::unordered_map<int, Moon> moonsById;
```

## Passes

```
std::array<Moon, kMaxMoons> moons; // ordered by stable id
```
