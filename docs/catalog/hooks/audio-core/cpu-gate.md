<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# cpu-gate

`cpu-gate`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/cpu-gate.mts)

Refuses to land a branch that changed audio code without a CPU report for that code, with its worst block inside the budget

cpu-gate (PreToolUse, Bash): a branch that changed audio code lands only with a CPU report, for that code, whose worst block is within the budget (KWB-264: one build's CPU gate printed NOT met at 87 to 92 % of the deadline on one core, against the 50 % budget, and nothing stopped the stages that followed it; the user heard it as a crunch in a host). A project may set in layout.json: "cpu": { "code": ["src/audio/**", ...], "report": "build/evidence/**/cpu*.json", "budget": 0.5 } code defaults to the layout's audio, engines and dsp folders; report and budget to the values shown. The report is a path, a glob or a list of them (KWB-472: build/evidence is write-once, so each run writes a new file); the gate reads the file on the branch whose own "code" is the audio code's key now, never the newest by time. It is what the project's CPU benchmark writes (cpu-worst-case-per-block), committed on the branch: { "code": "<node .claude/hooks/cpu-gate.mjs --key>", "verdict": "pass" | "fail", "worst": <the worst block's share of its deadline, 0..>, "threads": <how many threads render the voices>, "case": "<what was played, the rate and block size>" } "code" is the hash of the audio code it measured (look-gate's codeKey), so a report goes stale when that code moves. At a landing (`git merge <branch>` on a trunk) a branch whose audio code changed needs its report on the branch, fresh, with verdict "pass" and "worst" within the budget; anything else refuses. Over the budget on one thread names the worker pool (voices-spread-over-cores): one core cannot hold that machine. `--selftest` proves it; `--key` prints the code's key. A judge on the hook contract: it writes no file.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
