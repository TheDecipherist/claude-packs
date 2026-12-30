<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-crlf-in-scripts

`no-crlf-in-scripts`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/no-crlf-in-scripts.json)

A shell script with CRLF endings fails inside Linux containers with 'no such file or directory' on the shebang. LF only; .gitattributes enforces it for everyone.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

## The pattern

Flags `m`.

```
\r$
```

## Refused

```
#!/bin/sh
echo hi
```

## Passes

```
#!/bin/sh
set -eu
echo starting
```
