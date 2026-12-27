<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# nginx-no-crlf

`nginx-no-crlf`, a lesson check of the `nginx` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/nginx/checks/nginx-no-crlf.json)

A CRLF nginx.conf fails nginx -t inside a Linux container with a nonsensical error. LF only.

The rule it holds: [nginx-production](../../rules/nginx/nginx-production.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags `m`.

```
\r$
```

## Refused

```
server {
}
```

## Passes

```
server {
}
```
