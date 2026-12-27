<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-not-x-but-y

`no-not-x-but-y`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/no-not-x-but-y.json)

Mirrored constructions read generated. Make it a plain statement.

The rule it holds: [rhythm-like-talk](../../rules/writing/rhythm-like-talk.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`.

## The pattern

Flags `i`.

```
\bnot (?:just |only |merely )?[^.,;\n]{1,40}, but\b|\bit(?:'s| is) not [^.\n]{1,40}\.\s+it(?:'s| is)\b
```

## Refused

```
It's not a bug. It's a band-aid.
This is not a tool, but a way of life.
```

## Passes

```
It's a band-aid.
It is not done yet.
```
