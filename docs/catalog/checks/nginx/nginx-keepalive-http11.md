<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# nginx-keepalive-http11

`nginx-keepalive-http11`, a lesson check of the `nginx` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/nginx/checks/nginx-keepalive-http11.json)

upstream keepalive only works with HTTP/1.1 and a cleared Connection header; without them every proxied request opens a new connection.

The rule it holds: [nginx-production](../../rules/nginx/nginx-production.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags ``, mode `needs`.

```
\bkeepalive\s+\d+\s*;
```

## Refused

```
upstream api { server api:3000; keepalive 32; }
```

## Passes

```
upstream api { server api:3000; keepalive 32; }
location / { proxy_http_version 1.1; proxy_set_header Connection ""; proxy_pass http://api; }
```
