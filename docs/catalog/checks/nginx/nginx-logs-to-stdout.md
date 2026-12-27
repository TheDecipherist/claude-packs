<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# nginx-logs-to-stdout

`nginx-logs-to-stdout`, a lesson check of the `nginx` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/nginx/checks/nginx-logs-to-stdout.json)

A log file inside the container is invisible to the Docker log driver and fills the writable layer. /dev/stdout and /dev/stderr.

The rule it holds: [nginx-production](../../rules/nginx/nginx-production.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags ``.

```
\b(?:access|error)_log\s+/var/log/
```

## Refused

```
access_log /var/log/nginx/access.log;
```

## Passes

```
access_log /dev/stdout json;
error_log /dev/stderr warn;
```
