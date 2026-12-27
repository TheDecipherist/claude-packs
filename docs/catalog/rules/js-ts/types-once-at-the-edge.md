<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A shared type is declared once, not cast at each use

`types-once-at-the-edge`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/types-once-at-the-edge.md)

Always do:
- Declare the session, the user and the request context once, with module augmentation or one typed accessor.

Never do:
- Repeat `as { user: ... }` at every use.

## Check
`session-user-typed-once`.
