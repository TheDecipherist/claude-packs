<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ds-pages-compose-primitives

`ds-pages-compose-primitives`, a lesson check of the `web` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/web/checks/ds-pages-compose-primitives.json)

A raw <button>/<input>/<select>/<textarea> in a page is an unstyled control one wave away from an unstyled surface. Compose Button and Field from the primitives module.

The rule it holds: [ui-primitives-one-module](../../rules/web/ui-primitives-one-module.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `**/out/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/*.stories.*`, `**/components/ui/**`, `**/ui/**`.

## The pattern

Flags ``.

```
<(?:button|input|select|textarea)[\s>/]
```

## Refused

```
<button className="px-3 py-1 rounded" onClick={save}>Save</button>
```

## Passes

```
<Button onClick={save}>Save changes</Button>
```
