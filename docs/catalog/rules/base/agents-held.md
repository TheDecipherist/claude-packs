<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A lead with agents running keeps its turn open, or is woken

`agents-held`, a rule of the `base` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/base/rules/agents-held.md)

A `claude -p` session ends when its turn ends, and every agent it started in the background is stopped with it. One run's session started four agents in the background and ended its turn; all four were stopped mid-work (KWB-124). A background agent lives as long as the turn is open, and its completion reaches the lead at its next tool-call boundary (KWB-199, measured in `build/evidence/KWB-199/summary.md`).

In a session with someone there the agents live on after the turn ends, but the lead does nothing until it is spoken to: a user went to bed, and for seven hours nobody merged the agents' work or saw one that had stalled (KWB-601).

Always do:
- In a run with nobody there (a work order's `run.sh`, any `claude -p`), either start each agent in the foreground, every independent agent in the same message, up to the project's agent limit: they run side by side, and the turn waits for them; or, with work of your own, start the wave in the background and keep the turn open with short calls of your own, merging and refilling each slot when its notification arrives.
- Split a wave into agents of similar size, and give a long list to several agents, not one: the turn waits for the slowest, so the others' slots idle and their work stays unmerged (KWB-199).
- Wait for the agents still running in the foreground when no work of your own is left.
- In a session with someone there, before ending a turn with agents running, have a wake-up due within half an hour: a recurring `CronCreate` job every 20 minutes (`7,27,47 * * * *`), or in `/loop` a `ScheduleWakeup`.
- At each wake-up: merge each finished agent's work, start the next ready item in each free slot, and check any agent with no commit or push in 45 minutes. Delete the job with `CronDelete` when no agent is running and no work is ready.

Never do:
- With nobody there, end a turn with an agent running (never end a turn with an agent running): `agents-held` refuses the end of the turn while an agent started in the background has not returned.
- With someone there, end a turn with an agent running and no wake-up scheduled: `agents-held` refuses that too.
- Start a foreground agent while background ones run: a foreground agent hides the notifications until it returns.
- Start agents one per message in the foreground: each holds the turn until it ends, so they run one at a time.
