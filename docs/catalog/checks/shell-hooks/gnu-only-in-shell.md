<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# gnu-only-in-shell

`gnu-only-in-shell`, a lesson check of the `shell-hooks` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/shell-hooks/checks/gnu-only-in-shell.json)

GNU-only: on macOS `date +%N` prints the literal N, sha1sum/stat -c/readlink -f do not exist, and the hook exits non-zero, which blocks every tool call. Use node -e for time, hashes and file stats.

The rule it holds: [hooks-portable-anchored-quoted](../../rules/shell-hooks/hooks-portable-anchored-quoted.md).

It reads `**/*.sh`, leaving out `**/node_modules/**`.

## The pattern

Flags ``.

```
\bdate\s+\+\S*%\d*N|\b(?:sha1|sha256|md5)sum\b|\bstat\s+-c\b|\breadlink\s+-f\b|\bsed\s+-i\s+(?!'')(?!\")[^\s]
```

## Refused

```
NOW=$(date +%s%3N)
```

## Passes

```
NOW=$(node -e 'console.log(Date.now())')
H=$(node -e 'const c=require("node:crypto");console.log(c.createHash("sha1").update(process.argv[1]).digest("hex").slice(0,12))' "$DIR")
```
