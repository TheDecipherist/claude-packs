<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ws-identity-from-message

`ws-identity-from-message`, a lesson check of the `websocket` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/websocket/checks/ws-identity-from-message.json)

Identity comes from the authenticated connection, and a message can only name what that connection owns.

The rule it holds: [identity-comes-from-the-connection](../../rules/websocket/identity-comes-from-the-connection.md).

It reads `**/*.ts`, `**/*.js`, `**/*.mjs`, `**/*.cjs`, leaving out `**/tests/**`, `**/test/**`, `**/*.test.*`, `**/*.spec.*`, `**/e2e/**`, `**/node_modules/**`, `**/dist/**`, `**/build/**`, `**/.next/**`.

## The pattern

Flags ``.

```
\b\w+\(\s*msg\.(?:agent_id|user_id|company_id|tenant_id|command_id|session_id)\b
```

## Refused

```
streamManager.updateHeartbeat(msg.agent_id, msg.status);
```

## Passes

```
streamManager.updateHeartbeat(conn.agentId, msg.status);
```
