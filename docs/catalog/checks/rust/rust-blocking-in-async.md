<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rust-blocking-in-async

`rust-blocking-in-async`, a lesson check of the `rust` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/rust/checks/rust-blocking-in-async.json)

A blocking call in an async fn stops every task on that thread. Hand it to spawn_blocking, or use the runtime's own version.

The rule it holds: [rust-async-never-blocks](../../rules/rust/rust-async-never-blocks.md).

It reads `**/*.rs`, leaving out `**/tests/**`, `**/test/**`, `**/benches/**`, `**/examples/**`, `**/fixtures/**`, `**/test_data/**`, `**/testdata/**`, `**/fuzz/**`, `**/xtask/**`, `**/target/**`, `**/vendor/**`, `**/build.rs`, `**/tests.rs`, `**/test.rs`, `**/*_test.rs`, `**/*_tests.rs`, `**/test_*.rs`.

## The pattern

Flags ``.

```
\basync\s+fn\b[^{;]*\{(?:(?!\bfn\b|\|\||\bmove\s*\||\bspawn\w*\s*\(|\bunblock\s*\()[^}])*?\b(?:thread::sleep|std::fs::\w+|std::process::Command::new)\s*\(
```

## Refused

```
async fn wait() {
    std::thread::sleep(ONE_SECOND);
}
```

## Passes

```
async fn wait() {
    tokio::time::sleep(ONE_SECOND).await;
}
```
