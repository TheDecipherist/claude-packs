<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-no-mutable-global

`cpp-no-mutable-global`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-no-mutable-global.json)

A mutable global can be written by anything, from any thread, in any order. Own it in a class and pass it in. A name declared through a function type (`using Draw = void (Painter&); Draw paintTop;`) is a function, not a variable.

The rule it holds: [cpp-thread-contracts-are-code](../../rules/cpp/cpp-thread-contracts-are-code.md).

, leaving out `**/tests/**`, `**/test/**`, `**/probes/**`, `**/build/**`.

## The pattern

Flags `m`.

```
^(?:inline[ \t]+|static[ \t]+)?(?!const\b|constexpr\b|constinit\b|using\b|typedef\b|template\b|namespace\b|class\b|struct\b|enum\b|union\b|return\b|extern\b|public\b|private\b|protected\b|friend\b|thread_local\b|std::atomic\b|std::mutex\b|std::recursive_mutex\b|std::once_flag\b|void\b|else\b|goto\b|delete\b|throw\b|case\b)(?<type>[A-Za-z_][\w:]*)(?:<[^;()\n]*>)?[ \t*&]+[A-Za-z_]\w*[ \t]*(?:\[[^\]\n]*\][ \t]*)*(?:=(?!=)|\{[^}\n]*\}[ \t]*;|;)
```

## Refused

```
int gCount = 0;
std::vector<Item> gItems;
inline bool useOldLayout = false;
Settings gNow;
```

## Passes

```
const int kMax = 4;
std::atomic<int> gHits { 0 };
std::mutex gLock;
int f();
```
