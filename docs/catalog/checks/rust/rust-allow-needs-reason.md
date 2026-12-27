<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# rust-allow-needs-reason

`rust-allow-needs-reason`, a lesson check of the `rust` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/rust/checks/rust-allow-needs-reason.json)

A lint turned off with no reason stays off long after the reason is gone.

The rule it holds: [rust-lints-are-the-gate](../../rules/rust/rust-lints-are-the-gate.md).

It reads `**/*.rs`, leaving out `**/target/**`, `**/vendor/**`.

## The pattern

Flags ``.

```
#!?\[\s*(?:allow|expect)\s*\((?![^\]]*\breason\s*=)
```

## Refused

```
#[allow(dead_code)]
fn old() {}
```

## Passes

```
#[expect(dead_code, reason = "called from the FFI side")]
fn old() {}
```
