<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# nginx-csp-no-unsafe

`nginx-csp-no-unsafe`, a lesson check of the `nginx` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/nginx/checks/nginx-csp-no-unsafe.json)

'unsafe-inline' / 'unsafe-eval' make the CSP decorative. Use a nonce or a hash for the one inline script that needs it.

The rule it holds: [nginx-production](../../rules/nginx/nginx-production.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags ``.

```
'unsafe-(?:inline|eval)'
```

## Refused

```
add_header Content-Security-Policy "script-src 'self' 'unsafe-inline'" always;
```

## Passes

```
add_header Content-Security-Policy "script-src 'self' 'nonce-$request_id'; object-src 'none'; base-uri 'self'" always;
```
