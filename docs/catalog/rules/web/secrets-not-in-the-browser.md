<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Long-lived secrets stay out of browser storage

`secrets-not-in-the-browser`, a rule of the `web` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/web/rules/secrets-not-in-the-browser.md)

Always do:
- Keep sessions in `HttpOnly` cookies.

Never do:
- Put a refresh token or an API key in `localStorage`.

## Check
`secret-not-in-web-storage`.
