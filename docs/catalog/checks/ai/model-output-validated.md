<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# model-output-validated

`model-output-validated`, a lesson check of the `ai` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/ai/checks/model-output-validated.json)

This file calls a model but never parses the result with a schema. Model output is derived from untrusted input; it is data with a declared shape, validated with Zod before anything acts on it.

The rule it holds: [llm-pipeline-security](../../rules/ai/llm-pipeline-security.md).

, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `.claude/**`, `**/.claude/**`, `**/*.test.*`, `**/test/**`, `**/boundary.*`.

## The pattern

Flags ``, mode `needs`.

```
\.messages\.(?:create|stream)\s*\(|\.chat\.completions\.create\s*\(|\.responses\.create\s*\(|\bgenerateText\s*\(|\bstreamText\s*\(
```

## Refused

```
const r = await client.messages.create({ model, messages });
return JSON.parse(r.content[0].text);
```

## Passes

```
const r = await client.messages.create({ model, messages });
const out = CriticOutput.safeParse(parseJson(textOf(r)));
if (!out.success) throw new AdmiralError(ErrorCodes.VALIDATION, 'critic output off-schema');
```
