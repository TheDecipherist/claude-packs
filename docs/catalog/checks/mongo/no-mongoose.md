<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-mongoose

`no-mongoose`, a lesson check of the `mongo` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/mongo/checks/no-mongoose.json)

Mongoose is not used: the native driver plus Zod is the data layer.

The rule it holds: [driver-only-in-gateway](../../rules/mongo/driver-only-in-gateway.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/package.json`, leaving out `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`, `.claude/**`, `**/.claude/**`.

## The pattern

Flags ``.

```
[\"']mongoose[\"']
```

## Refused

```
import mongoose from 'mongoose';
```

## Passes

```
import { MongoClient } from 'mongodb';
```
