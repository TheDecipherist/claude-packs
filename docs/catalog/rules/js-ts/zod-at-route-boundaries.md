<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Every Fastify route declares a Zod schema

`zod-at-route-boundaries`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/zod-at-route-boundaries.md)

Untyped input matters for MongoDB too: an unvalidated `{ "email": { "$ne": null } }` body becomes a query operator, and Zod keeps `email` a string.

Always do:
- Validate each route's input (`body`, `querystring`, `params`, `headers` as needed) with Zod through Fastify's type provider, so handlers only ever see parsed data.
- Register routes only through one helper whose type requires a schema (`defineRoute({ method, url, schema, handler })`, `schema` required, not optional).
- Adjust any lint selector to the folder where the project's routes live.

Never do:
- Read `request.body` unvalidated.
- Register a route directly on `app`, `fastify` or `server` (`.get`, `.post`, `.route`), outside the helper.

## Check
Where the project has ESLint: `no-restricted-syntax` on a `CallExpression` whose callee is `app|fastify|server` with `get|post|put|patch|delete|route`, with the message "Register routes through defineRoute() so a schema is required."
