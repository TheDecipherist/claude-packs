<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# API tests go through Fastify's inject(), never a bound port

`tests-use-inject`, a rule of the `fastify` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/fastify/rules/tests-use-inject.md)

Always do:
- Build the server with `buildServer()` and call `app.inject({ method, url, payload })` in every API test, then `app.close()`.
- Cover each route's success, its validation failure and its error contract reply.

Never do:
- Call `listen()` in a test, or reach a real network service; fake the adapters.
