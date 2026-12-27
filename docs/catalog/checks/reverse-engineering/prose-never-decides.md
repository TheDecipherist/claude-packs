<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# prose-never-decides

`prose-never-decides`, a lesson check of the `reverse-engineering` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/reverse-engineering/checks/prose-never-decides.json)

A substring of a description decides nothing: "turned off" once switched echoes on, and 93 reverbs measured as delays. Use the record field.

The rule it holds: [account-every-term](../../rules/reverse-engineering/account-every-term.md).

It reads `**/*.cpp`, `**/*.cc`, `**/*.h`, `**/*.hpp`, `**/*.mm`, leaving out `**/build/**`, `**/out/**`, `**/_deps/**`, `**/JUCE/**`, `**/node_modules/**`.

## The pattern

Flags ``.

```
["'][^"'\n]+["']\s+in\s+\w*(?:desc|comment|prose)\w*|\b\w*(?:desc|comment|prose)\w*\.(?:contains|find|includes|indexOf)\s*\(
```

## Refused

```
is_echo = "echo" in desc
```

## Passes

```
is_echo = rec.keyword == KW_ECHO
```
