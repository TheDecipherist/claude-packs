<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# docker-exec-form

`docker-exec-form`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/docker-exec-form.json)

Shell-form CMD/ENTRYPOINT runs the app under sh -c: sh is PID 1, swallows SIGTERM, and the app never shuts down cleanly. Use the JSON-array form.

The rule it holds: [docker-exec-form](../../rules/docker/docker-exec-form.md).

, leaving out `**/node_modules/**`.

## The pattern

Flags `m`.

```
(?<!\\\s*\n)^\s*(CMD|ENTRYPOINT)\s+(?!\[)\S
```

## Refused

```
CMD node dist/index.js
```

## Passes

```
ENTRYPOINT ["node", "dist/index.js"]
HEALTHCHECK --interval=30s \
  CMD curl -f http://localhost/ || exit 1
```
