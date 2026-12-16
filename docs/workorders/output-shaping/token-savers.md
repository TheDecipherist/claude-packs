# Token savers, measured (2026-12-16)

Read for W1 to W5. The user: take LeanCTX as the model for how Bash output is shaped, and never starve the agent as RTK does.

## What the popular ones do to the bill

Stars on GitHub the same day: RTK 90,096, Headroom 82,166, context-mode 41,668, LeanCTX 3,991. Stars do not follow the measurements.

- 100 SWE-bench Verified tasks, Claude Code, Sonnet 4.6, graded (daseinlabs/code-compression-bench, FACT-VS-FICTION.md), total cost against no tool:
  Parsec -39%, Fermat -22% (run later), Caveman -19%, Woz -13%, RTK +13%, Headroom +44%. I did not check who runs the bench.
- JetBrains, 80 clean pairs, Claude Code with Sonnet 5: RTK +7.6% at low effort (p=0.004), no change at high effort, quality unchanged.
- Quesma, over 1,500 dollars of runs: RTK 5% cheaper on Fable, 5% dearer on DeepSeek, where each turn was 7% smaller and there were 18% more turns.
- arXiv 2607.12161: 38.4% fewer tool-output tokens and a bill 6.8% higher. Cache traffic was about 87% of the reconstructed cost.
- Entelligentsia/tokbench, one run each, so weak: RTK +27%, LeanCTX +38% to +59%, Headroom +43% input tokens. LeanCTX did not win either.

One extra turn sends the whole context again, so a cut that costs a turn loses. W5 judges a profile on the billed cost and the turns of the
whole task; tokens removed is not a result.

## What to take from LeanCTX (Apache-2.0, `rust/src/shell/compress/`)

- A failed command is never shaped for loss: a non-zero exit keeps its output, capped in size only (`compress_for_outcome`).
- Output that is the point of the command is left alone (`is_verbatim_output`): file views, `sed -n`, API and JSON data, database answers.
- Diffs and searches have their own light treatment, never the general one (`has_structural_output`, `is_source_search`).
- A floor: under 50 tokens saved, the whole output is cheaper (`MIN_USEFUL_SAVINGS`).
- After shaping, the facts that matter (failing tests, error codes, places) are checked to be there, or the original is sent.

Not taken: its word dictionary (`function` to `fn`), which its own comments record corrupting code, and dropping columns of data.
This order stays stricter on diffs, which it never shapes.
