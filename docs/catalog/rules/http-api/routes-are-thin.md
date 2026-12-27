<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A route is thin: it names the path, its schemas and its handler, nothing else

`routes-are-thin`, a rule of the `http-api` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/http-api/rules/routes-are-thin.md)

Always do:
- Give every route its method, its path, the request and response schemas it imports, and one handler call.
- Put the route's work (rules, decisions, calls to adapters) in its handler.

Never do:
- Query a database, call another service or hold business rules in a route file.
- Write a schema in a route: import it.
