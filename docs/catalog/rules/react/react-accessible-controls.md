<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every control has a name, and every dialog says it is one

`react-accessible-controls`, a rule of the `react` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/react/rules/react-accessible-controls.md)

Always do:
- Give an icon-only button an `aria-label`.
- Tie every label to its field with `htmlFor`.
- Give a modal `role="dialog"` and `aria-modal`, and move focus into it.

Never do:
- Use a clickable `div` where a `button` belongs.

## Check
`dialog-needs-role`, `icon-button-needs-name`, `label-needs-a-field`.
