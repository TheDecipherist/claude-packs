<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# go-unmarshal-error-ignored

`go-unmarshal-error-ignored`, a lesson check of the `go` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/go/checks/go-unmarshal-error-ignored.json)

A discarded parse error turns bad input into empty data.

The rule it holds: [go-errors-are-handled](../../rules/go/go-errors-are-handled.md).

It reads `**/*.go`, leaving out `**/*_test.go`, `**/vendor/**`.

## The pattern

Flags ``.

```
_\s*=\s*json\.Unmarshal\(
```

## Refused

```
_ = json.Unmarshal(raw, &rows)
```

## Passes

```
if err := json.Unmarshal(raw, &rows); err != nil { return Fail(err.Error()) }
```
