<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# ends-by-itself

`ends-by-itself`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/ends-by-itself.mts)

Refuses a command that never ends by itself and has no timer, in the foreground or as a background job and wherever it runs: `tail -f`, `journalctl -f`, `docker logs -f`, `watch`, `yes`, `ping` with no count, `less +F`, `sleep infinity`, a dev server or a watch mode. `timeout N` in front, or the end a tool gives itself (`tail --pid`, `ping -c`), lets it pass

ends-by-itself (PreToolUse, Bash; KWB-447): a command that never ends by itself carries a timer. An agent started `tail -n +1 -f <log>` as a background job and waited for its completion notification; tail -f never exits, so it waited about two hours. `no-polling` knew `tail -f` but judges only what stays in the project, and the run was in the archive folder. This hook judges a command wherever it runs, in the foreground and in the background alike (a background run is the case that happened). Refused: tail -f/-F/--follow, journalctl -f, docker/kubectl logs -f, watch, yes, ping with no count, less +F, sleep infinity, a dev server or a watch mode (npm run dev, vite, nodemon, tsc --watch, jest --watch, cargo watch). Allowed: `timeout N` / `gtimeout N` in front, and an end the tool has (`tail --pid=N -f`, `ping -c N`, `watch -g`).

## When it runs

- PreToolUse, on `Bash`
