<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# webhook-dedupes-event-id

`webhook-dedupes-event-id`, a lesson check of the `http-api` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/http-api/checks/webhook-dedupes-event-id.json)

Every provider delivers at least once, so a handler with no dedupe key eventually bills or downgrades twice.

The rule it holds: [routes-validate-and-answer](../../rules/http-api/routes-validate-and-answer.md).

It reads `**/webhook*/**`, `**/webhook*.ts`, `**/webhook*.js`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``, mode `needs`.

```
\.webhooks\.constructEvent\(
```

## Refused

```
stripe.webhooks.constructEvent(b, s, k);
```

## Passes

```
stripe.webhooks.constructEvent(b, s, k); if (await seen(event.id)) return ok();
```
