<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# "Done" means evidence from this turn

`done-means-fresh-evidence`, a rule of the `synth-creator` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/synth-creator/rules/done-means-fresh-evidence.md)

Always do:
- Before saying done, fixed, passing, faster or "sounds the same", run the command that proves it in this turn and quote its verdict: test-verdict JSON, null-test result in dBFS, benchmark p99, golden-image score.
- Say exactly what was not verified, and why ("not run on Windows", "listened only, not measured").
- Treat a subagent's report as a claim. Check its diff and re-run its verdict before passing it on.
- Tick a step that touches sound or UI only on the app the user opens: the four proofs of `the-launched-app-proves-the-step`, fresh for the code as it stands. `app-proof` refuses the tick without them.
- Call a visible change done only when the binary the user will launch holds it: build, open it, and look (the `can-the-user-open-it` skill). A picture of the spec is no evidence.
- After a change to a shared package, name every unit that links it and rebuild each one: until then the change reaches nobody.
- When the change is written and committed but not in a binary the user can open, say so: "written and committed; not in a binary the user can open yet".
- Read a probe's output only when it is new this run (`a-gate-measures-the-real-thing` holds how).

Never do:
- Report success from memory of an earlier run, from a build that only compiled, or from "should work".
- Report a partial pass as a pass.
