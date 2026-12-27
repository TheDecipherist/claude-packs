<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A comment goes at the end of its line, after the code, never in the middle of it

`comment-goes-after-the-code`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/comment-goes-after-the-code.md)

A `//` put in the middle of a line swallows every statement after it, and the file still compiles.

Always do:
- Put a trailing comment after the last statement of its line.
- Put a note about the next statement on a line of its own, above it.

Never do:
- Put `//` before code on the same line, so that a statement after it becomes part of the comment.

## Check
`no-code-after-midline-comment` refuses an edit that adds a line with code after a mid-line `//`.
