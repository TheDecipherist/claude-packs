<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-no-unchecked-fwrite

`cpp-no-unchecked-fwrite`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-no-unchecked-fwrite.json)

A truncated output file is read later as data, far from the failure. Check what was written.

The rule it holds: [cpp-absent-and-failed-are-types](../../rules/cpp/cpp-absent-and-failed-are-types.md).

, leaving out `**/build/**`.

## The pattern

Flags `m`.

```
(?:^|[;{}])[ \t]*(?:std::)?fwrite\s*\(
```

## Refused

```
std::fwrite (a.data(), 4, a.size(), f);
```

## Passes

```
if (std::fwrite (b, 1, n, f) != n) return false;
```
