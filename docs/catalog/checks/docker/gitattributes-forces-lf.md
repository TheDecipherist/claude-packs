<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# gitattributes-forces-lf

`gitattributes-forces-lf`, a lesson check of the `docker` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/docker/checks/gitattributes-forces-lf.json)

Without `* text=auto eol=lf` a Windows checkout converts scripts and Dockerfiles to CRLF and the container cannot run them.

The rule it holds: [dockerfile-production](../../rules/docker/dockerfile-production.md).

It reads `**/.gitattributes`.

## The pattern

Flags `m`, mode `needs`.

```
[\s\S]
```

## Refused

```
*.png binary
```

## Passes

```
* text=auto eol=lf
*.png binary
```
