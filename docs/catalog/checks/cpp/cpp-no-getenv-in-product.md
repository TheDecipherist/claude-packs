<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpp-no-getenv-in-product

`cpp-no-getenv-in-product`, a lesson check of the `cpp` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/cpp/checks/cpp-no-getenv-in-product.json)

A shipped binary must not read switches from the environment: each one is a branch no customer needs, and some make it hang or lift a safety limit. Configuration comes in through one place; a test fault lives in the test build.

The rule it holds: [cpp-faults-only-in-the-test-build](../../rules/cpp/cpp-faults-only-in-the-test-build.md).

, leaving out `**/tests/**`, `**/test/**`, `**/probes/**`, `**/gates/**`, `**/harness/**`, `**/tools/**`, `**/build/**`.

## The pattern

Flags ``.

```
(?<![\w.>])(?:std::)?(?:secure_)?getenv\s*\(
```

## Refused

```
const bool faultLate = std::getenv ("APP_FAULT_LATE") != nullptr;
if (const char* e = getenv ("APP_WORKERS")) n = parse (e);
```

## Passes

```
const Config cfg = Config::fromArgs (argc, argv);
```
