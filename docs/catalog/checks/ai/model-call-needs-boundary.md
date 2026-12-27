<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# model-call-needs-boundary

`model-call-needs-boundary`, a lesson check of the `ai` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ai/checks/model-call-needs-boundary.json)

This file calls a model but never applies the SHA-256 boundary. Any diff, title, page or user text reaching the prompt raw is a prompt-injection path. Build the user content from wrapBoundary(...).

The rule it holds: [ai-input-sha-boundary](../../rules/ai/ai-input-sha-boundary.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/*.spec.*`, `**/test/**`, `**/tests/**`, `**/boundary.*`.

## The pattern

Flags ``, mode `needs`.

```
\.messages\.(?:create|parse|stream)\s*\(|\.beta\.messages\.\w+\s*\(|\.chat\.completions\.create\s*\(|\.responses\.create\s*\(|\bgenerateText\s*\(|\bgenerateObject\s*\(|\bstreamText\s*\(
```

## Refused

```
const res = await client.messages.create({ model, messages: [{ role: 'user', content: `# Diff\n${input.diff}` }] });
```

## Passes

```
const content = `${TEMPLATE}\n${wrapBoundary(input.diff, 'executor diff')}`;
const res = await client.messages.create({ model, messages: [{ role: 'user', content }] });
```
