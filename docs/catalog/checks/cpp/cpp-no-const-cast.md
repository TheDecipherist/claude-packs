<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-no-const-cast

`cpp-no-const-cast`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-no-const-cast.json)

const is a promise to the caller, and the compiler keeps trusting it after the cast has broken it. Take a non-const reference, or mark what really changes mutable.

The rule it holds: [cpp-numbers-and-casts](../../rules/cpp/cpp-numbers-and-casts.md).

, leaving out `**/build/**`.

## The pattern

Flags ``.

```
\bconst_cast\s*<
```

## Refused

```
auto& rng = const_cast<World&> (w).random();
```

## Passes

```
World& ww = world;
```
