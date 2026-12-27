<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# app-proof

`app-proof`, a hook of the `synth-creator` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/synth-creator/hooks/app-proof.mts)

Refuses to tick, finish or land a synth step that changed the app until fresh proofs exist from the app the user opens

app-proof (PreToolUse, Write|Edit|MultiEdit|NotebookEdit|Bash): a step that changed the app's code (what makes sound or draws the UI) is not ticked, finished or landed without fresh proofs of the app the user opens (KWB-377). A synth was called 16 of 20 steps done on harness evidence while its standalone played no note, beeped at its keys, crashed on Bluetooth MIDI, moved 15 of 111 controls audibly and never followed a patch change; done-means-fresh-evidence said so, and nothing enforced it. It judges three routes to "done": - a write to build.md that ticks a step line (`- [x] ...`) not ticked before; - the project's step tool finishing a step (`<commands.step> finish`, or any `step.py finish`); - a landing (`git merge <branch>` on a trunk), as look-gate and cpu-gate read one. Each proof (lib/app-proof-report.mts: launched, controls, follows, voices, layers) whose code the branch changed since the trunk needs its report, passing, for the code as it stands: its "code" equal to `node .claude/hooks/app-proof.mjs --key <name>`. A tick and a finish read the working tree; a landing reads the branch. A layout turns a proof off with `"appProof": { "<name>": false }`. A report is a claim until the lead has run the gate: its key moves with every change to the code it proves, so an agent's old report never stands for code changed after it. `--selftest` proves it; `--key <name>` prints a proof's key. A judge on the hook contract: it writes no file.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
