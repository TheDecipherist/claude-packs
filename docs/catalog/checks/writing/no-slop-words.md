<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-slop-words

`no-slop-words`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/no-slop-words.json)

The short slop list: these words read generated. The list does not grow.

The rule it holds: [no-stock-language](../../rules/writing/no-stock-language.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`.

## The pattern

Flags `i`.

```
\b(?:delv(?:e|es|ing)|tapestry|testament|landscape|journey|seamless(?:ly)?|robust|game-changer|crucial|dive into|unleash(?:es|ing)?|leverag(?:e|es|ing)|supercharg(?:e|es|ing))\b
```

## Refused

```
A robust way to leverage your data.
```

## Passes

```
A way to use your data that has not failed in a year of use.
```
