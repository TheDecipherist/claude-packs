<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-time-or-date

`no-time-or-date`, a lesson check of the `writing` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/writing/checks/no-time-or-date.json)

No time or date references at all: they are a major AI tell. A duration the author states is the only exception.

The rule it holds: [no-time-or-date](../../rules/writing/no-time-or-date.md).

, leaving out `**/node_modules/**`, `**/CHANGELOG*`, `articles/**`, `**/articles/**`, `blog/**`, `**/blog/**`, `posts/**`, `**/posts/**`, `content/**`, `**/content/**`, `drafts/**`.

## The pattern

Flags `i`.

```
\b(?:in|last|this|next|since) (?:January|February|March|April|June|July|August|September|October|November|December)\b|\b(?:January|February|March|April|June|July|August|September|October|November|December|May) (?:\d{1,2}, )?\d{4}\b|\b(?:last|this|next) (?:year|month|week)\b|\b\d+ (?:days?|weeks?|months?|years?) ago\b|\bat \d{1,2}(?::\d\d)?\s?(?:am|pm)\b|\brecently\b
```

## Refused

```
I started this last year, in June, at 11pm.
```

## Passes

```
I have been doing this for about 10 years.
The list may grow.
```
