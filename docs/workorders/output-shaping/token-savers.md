# Token savers, measured (2026-12-16)

Read for W1 to W5. The user: take LeanCTX as the model for how Bash output is shaped, and never starve the agent as RTK does.

## What the popular ones do to the bill

Stars on GitHub the same day: RTK 90,096, Headroom 82,166, context-mode 41,668, LeanCTX 3,991. Stars do not follow the measurements.

- 100 SWE-bench Verified tasks, Claude Code, Sonnet 4.6, graded (daseinlabs/code-compression-bench, FACT-VS-FICTION.md), total cost against no tool:
  Parsec -39%, Fermat -22% (run later), Caveman -19%, Woz -13%, RTK +13%, Headroom +44%. The bench and Parsec share one GitHub
  organisation, and each arm ran once: a lead, never a proof.
- JetBrains, 80 clean pairs, Claude Code with Sonnet 5: RTK +7.6% at low effort (p=0.004), no change at high effort, quality unchanged.
- Quesma, over 1,500 dollars of runs: RTK 5% cheaper on Fable, 5% dearer on DeepSeek, where each turn was 7% smaller and there were 18% more turns.
- arXiv 2607.12161: 38.4% fewer tool-output tokens and a bill 6.8% higher. Cache traffic was about 87% of the reconstructed cost.
- Entelligentsia/tokbench, one run each, so weak: RTK +27%, LeanCTX +38% to +59%, Headroom +43% input tokens. LeanCTX did not win either.

One extra turn sends the whole context again, so a cut that costs a turn loses. W5 judges a profile on the billed cost and the turns of the
whole task; tokens removed is not a result.

- Kontext (2026-11-21), Claude Code with Opus 5.5, 22 tickets, 5 runs each, with intervals: Caveman +6.9%, RTK +3.7%, Headroom +7.7%,
  SWE-Pruner +2.2%, Parsec +8.4%. Nothing saved reliably; Headroom's and Parsec's rises are reliable. The page does not say whether they sell a rival.
- The arXiv paper above, 712 runs an arm: plain-rule RTK -2.7% (-5.6 to -0.1), RTK with a model +6.8%, Headroom +48.4%.
- TokenEconomizer (arXiv 2610.22732, its authors' own numbers): 18.4 to 30.9% lower cost by changing behaviour, short per-repository hints,
  unused tool schemas left out, failure loops stopped. Same direction as W2b (turns), and larger than any output compressor.
- Nobody independent has measured LeanCTX properly. The user's own test put it ahead of RTK; W5 runs it as an arm.

## Why the others cost more, and the law each gives this order

- About 95% of Claude Code's tokens are cache reads, the cheapest kind. Text already sent is never changed: a rewrite turns a cheap read into
  a write (Headroom removed 2.3% of the bytes, cache writes rose 21%). Output is shaped once, as it arrives, and stays as it is.
- Instructions cost input on every turn (Caveman +7.3%, SWE-Pruner +19% on Codex). The shaper adds a footer and no standing text to speak of.
- Byte-changed code breaks edits (patches that applied fell from 27 to 15 of 40). Lines are kept exact or left out, never reworded.
- A model that guesses what matters was slow (Parsec's scorer timed out on 456 of 1,013 requests) and saved nothing reliable. Plain rules only,
  each proved on recorded output: only text shown to be unused goes (progress lines, repeats, colour codes), never what is merely long.
- A do-nothing hook scored 80 of 110 where the stock agent scored 90, so noise is large. W5 needs a do-nothing arm, many runs and an interval.

## What to take from LeanCTX (Apache-2.0, `rust/src/shell/compress/`)

- A failed command is never shaped for loss: a non-zero exit keeps its output, capped in size only (`compress_for_outcome`).
- Output that is the point of the command is left alone (`is_verbatim_output`): file views, `sed -n`, API and JSON data, database answers.
- Diffs and searches have their own light treatment, never the general one (`has_structural_output`, `is_source_search`).
- A floor: under 50 tokens saved, the whole output is cheaper (`MIN_USEFUL_SAVINGS`).
- After shaping, the facts that matter (failing tests, error codes, places) are checked to be there, or the original is sent.

Not taken: its word dictionary (`function` to `fn`), which its own comments record corrupting code, and dropping columns of data.
This order stays stricter on diffs, which it never shapes.
