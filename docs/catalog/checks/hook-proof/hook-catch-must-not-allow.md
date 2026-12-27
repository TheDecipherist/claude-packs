<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# hook-catch-must-not-allow

`hook-catch-must-not-allow`, a lesson check of the `hook-proof` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/hook-proof/checks/hook-catch-must-not-allow.json)

A catch that returns 0 turns a crashed guard into a passed call. Only an event that cannot be parsed may be let through.

The rule it holds: [a-refusal-is-exit-2](../../rules/hook-proof/a-refusal-is-exit-2.md).

, leaving out `**/node_modules/**`, `**/*.test.*`.

## The pattern

Flags ``.

```
(?<!JSON\.parse\([^\n]*)\bcatch\b\s*(?:\([^)]*\))?\s*\{\s*(?:return 0\b|process\.exit\(0\))|\bexcept\b[^\n]*:\s*\n\s*(?:return 0\b|sys\.exit\(0\))
```

## Refused

```
try {
  judge(payload);
} catch (e) {
  return 0;
}
```

## Passes

```
try { payload = JSON.parse(text); } catch { return 0; }
try {
  judge(payload);
} catch (e) {
  process.stderr.write(String(e));
  return 2;
}
```
