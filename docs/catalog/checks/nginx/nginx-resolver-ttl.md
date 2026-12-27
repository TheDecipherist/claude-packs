<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# nginx-resolver-ttl

`nginx-resolver-ttl`, a lesson check of the `nginx` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/nginx/checks/nginx-resolver-ttl.json)

Without a resolver with a TTL, NGINX resolves the upstream once at startup and keeps sending traffic to a replaced container's dead IP.

The rule it holds: [nginx-production](../../rules/nginx/nginx-production.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags ``, mode `needs`.

```
\bproxy_pass\b
```

## Refused

```
location / { proxy_pass http://api:3000; }
```

## Passes

```
http { resolver 127.0.0.11 ipv6=off valid=10s; server { location / { set $api http://api:3000; proxy_pass $api; } } }
```
