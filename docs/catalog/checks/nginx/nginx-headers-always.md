<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# nginx-headers-always

`nginx-headers-always`, a lesson check of the `nginx` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/nginx/checks/nginx-headers-always.json)

add_header without `always` is dropped on 4xx/5xx responses, so error pages ship without nosniff, frame protection or HSTS.

The rule it holds: [nginx-production](../../rules/nginx/nginx-production.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags ``.

```
\badd_header\s+(?:X-Frame-Options|X-Content-Type-Options|Strict-Transport-Security|Content-Security-Policy(?:-Report-Only)?|Referrer-Policy)\b(?![^;]*\balways\b)
```

## Refused

```
add_header X-Content-Type-Options nosniff;
```

## Passes

```
add_header X-Content-Type-Options nosniff always;
```
