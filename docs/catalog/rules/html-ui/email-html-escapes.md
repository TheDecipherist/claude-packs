<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# HTML email escapes every value, as a page does

`email-html-escapes`, a rule of the `html-ui` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/html-ui/rules/email-html-escapes.md)

Always do:
- Pass every value through the escaper when building HTML mail.

Never do:
- Put a name, a subject or any stored text into mail HTML unescaped.

## Check
`email-html-escapes`.
