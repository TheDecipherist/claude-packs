<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# go-exec-result-ignored

`go-exec-result-ignored`, a lesson check of the `go` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/go/checks/go-exec-result-ignored.json)

A discarded error on a state change reports success for work that failed.

The rule it holds: [go-errors-are-handled](../../rules/go/go-errors-are-handled.md).

It reads `**/*.go`, leaving out `**/*_test.go`, `**/vendor/**`.

## The pattern

Flags ``.

```
_,\s*_(?:,\s*_)?\s*=\s*[\w.]*(?:Exec\w*|Run|Shell|\w*Run|\w*Shell)\(
```

## Refused

```
_, _, _ = docker.ExecAndCapture(ctx, id, cmd)
```

## Passes

```
if _, _, err := docker.ExecAndCapture(ctx, id, cmd); err != nil { return Fail(err.Error()) }
```
