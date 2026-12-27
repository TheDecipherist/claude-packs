<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# refusals-judged

`refusals-judged`, a hook of the `base` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/base/hooks/refusals-judged.mts)

Opt-in. Refuses the end of a turn while a refusal this session met has no verdict (`logs mark <id> right|wrong`); its own send-backs left out, and a turn already sent back ends

refusals-judged: a turn ends only when every refusal this session met has its verdict (refusals-are-judged). The rule alone was not followed: supernova2's sessions 3 to 28 met 41 refusals and judged none (KWB-next), so no hook's worth could be read. A Stop hook. The refusals are the lines of .claude/logs/refusals.jsonl with this session's id and code 2 or a halt (a crash refused nothing and has no verdict), its own and run-keeps-going's send-backs left out (circular, and busywork); a verdict is a line of .claude/logs/verdicts.jsonl with the refusal's id, which `logs mark` writes. It never loops: it sends a turn back while one stays open, and the third send-back in a row over the same open refusals ends the turn (.claude/state/refusals-judged.json). Once was not enough: a refusal met after the send-back was never asked about (KWB-next). node refusals-judged.mjs --selftest

## When it runs

- Stop
