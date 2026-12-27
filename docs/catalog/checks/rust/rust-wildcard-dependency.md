<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rust-wildcard-dependency

`rust-wildcard-dependency`, a lesson check of the `rust` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/rust/checks/rust-wildcard-dependency.json)

A * version takes whatever is newest, and crates.io refuses it.

The rule it holds: [rust-lints-are-the-gate](../../rules/rust/rust-lints-are-the-gate.md).

It reads `**/Cargo.toml`, leaving out `**/target/**`, `**/vendor/**`.

## The pattern

Flags `m`.

```
(?:^[ \t]*[\w-]+\s*=\s*|\bversion\s*=\s*)"\*"
```

## Refused

```
serde = "*"
```

## Passes

```
serde = "1.0"
```
