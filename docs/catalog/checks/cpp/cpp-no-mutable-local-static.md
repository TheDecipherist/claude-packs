<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-no-mutable-local-static

`cpp-no-mutable-local-static`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-no-mutable-local-static.json)

A mutable static is one value for the whole process, shared by every instance and every thread, with nothing to say so. Pass the state in, or make it atomic.

The rule it holds: [cpp-thread-contracts-are-code](../../rules/cpp/cpp-thread-contracts-are-code.md).

, leaving out `**/tests/**`, `**/test/**`, `**/probes/**`, `**/gates/**`, `**/harness/**`, `**/tools/**`, `**/build/**`.

## The pattern

Flags `m`.

```
^[ \t]+(?:[^\n]*[;{][ \t]*)?static[ \t]+(?!const\b|constexpr\b|constinit\b|inline\b|void\b|assert\b|std::atomic\b|std::once_flag\b|std::mutex\b)[\w:<>,*& ]+?[ \t]+\w+[ \t]*(?:\[[^\]\n]*\][ \t]*)*(?:=|\{|;)
```

## Refused

```
    static std::vector<int> all; static bool built = false;
```

## Passes

```
    static const std::vector<int> table = make();
    static std::atomic<int> count { 0 };
    static Impl& instance();
```
