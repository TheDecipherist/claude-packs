<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-no-atoi

`cpp-no-atoi`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-no-atoi.json)

atoi cannot report failure, and stoi reports it by throwing, so neither belongs on text the program did not write itself.

The rule it holds: [cpp-absent-and-failed-are-types](../../rules/cpp/cpp-absent-and-failed-are-types.md).

, leaving out `**/build/**`.

## The pattern

Flags ``.

```
(?<![\w.>])(?:std::)?(?:atoi|atol|atoll|atof)\s*\(|\bstd::sto(?:i|l|ll|ul|ull|f|d|ld)\s*\(
```

## Refused

```
const int n = std::atoi (argv[1]);
```

## Passes

```
const auto [p, ec] = std::from_chars (s.data(), s.data() + s.size(), n);
```
