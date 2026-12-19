# The bug index

One index of past bugs, fixes, decisions and lessons, read by two hooks: `learn-as-you-go` (a new entry in a bug log: is it a repeat?) and `check-before-doing` (a task is starting: what do the logs say about it?). Built by `packs/base/tools/bug-index.mts` and `packs/base/hooks/lib/bug-index.mts` (KWB-448, KWB-449).

## What it holds

An entry per bug id, from the `bugs.md` and `workflow-bugs.md` of the projects beside the current one (the folder the project sits in, or `bugIndex.roots` in `.claude/layout.json`), of the current project, and the kit's own `workflow-bugs.md` (KWB rows) when a kit checkout is found (`CLAUDE_PACKS_KIT`, the project's `file:` link, or the project itself being the kit). A worktree is a copy and is left out.

Each entry: `id`, `project`, `file` and `line`, `status` (open or closed), `symptom`, `cause`, `names` (what it names: backticked words, paths, file names), `caught` (the text where its fix is told), and `prevention`.

`prevention` is one of:

| Value | Meaning |
|---|---|
| `kit: <hook\|rule\|skill\|check id> @ <kit commit>` | claude-packs holds the fix; the commit is the one that closed the KWB row |
| `project: <path>` | the project holds it (a test, a tool, a gate) |
| `none: <why>` | nothing can or should stop it |
| `open` | nothing says what prevents it (an unfixed bug, or a closed one that names no catch) |

It is read from an explicit `Prevention:` in the entry first (the rule `a-closed-bug-names-its-prevention`); where there is none it is read from what the log already says: a kit hook, rule, skill, check or tool named in the closed segment, a `KWB-n` the kit closed, a path, or "no code fault". Where nothing says, it is `open`. The log formats read: a table row (`| KF-1611 | ...`), a list item (`- B-2105 ...`, `- **B-3140 ...**`), a heading with a body (`## KF-1 ...`) and a dated bullet (`- [2026-09-09 18:00] ... -> ...`). A log with no entry of any of these forms (a prose log) is skipped and counted by `stats`.

## How it is kept

A cache file per machine: `$CLAUDE_PACKS_CACHE/bug-index.json`, else `$XDG_CACHE_HOME/claude-packs/`, else `~/.cache/claude-packs/`. Each log is read again only when its size or time moved; the kit's names and the commit each KWB row was closed in (one `git log -p` over the kit's log) only when the kit's HEAD moved. The cache is rebuilt by any hook or tool that asks; there is no network call. `bug-index export` writes the entries as sorted JSON with no times: the same logs give the same bytes.

## How it matches

Plain scored text, no model: tokens of the symptom, cause and names (names twice), words split at marks and camelCase, stop words and numbers out, a crude stem; IDF-weighted BM25 over the query's 24 rarest tokens, divided by what a document of average length holding every query word once would score, so the score runs from 0 to 1 whether the query is a whole entry or a task of a few words. A single shared word is never a match.

Vector search is not used yet: the logs are short and repeat their own words (a hook's name, a file, a tool), which is what a plain match finds; a plain match says which words it matched on, so the reader can judge it; and an embedding needs a model and a network call a hook may not make, or a model shipped in the kit. It is the next step if the measured misses show a repeat that shares no words with its first.

## The noise floor and the threshold

Measured on this machine's logs (2026-12-19): 4,865 entries from 33 projects (after folding entries with identical text: copied projects log the same bug twice), kit 388, project 132, none 8, open 4,337 (2,183 of them closed bugs that name no catch). 71 logs hold no id'd entry and are skipped.

The noise floor is the score of random pairs: an entry as the query (its 24 rarest tokens) against another entry, and its first 8 tokens as a short task against another, from a seeded walk (the same corpus always gives the same floor). On 3,000 pairs: median 0.000, 99th percentile 0.199, 99.9th 0.317, maximum 0.522. On 20,000 pairs: 0.185, 0.365 and 0.661; the largest are pairs that really are the same bug logged in two projects with different wording, not chance.

The threshold is the 99.9th percentile plus 0.1, and never under 0.45; a corpus under 300 entries has no floor worth measuring (a random pair is a real pair) and takes the minimum. Here it is 0.45. In the tests' planted world (18 real rows copied as text) the seed cases score above it (a `watch` holding a background job against KWB-447: 0.84; "unpack the XT firmware into the worktree" against KF-1611: 0.71) and the negative pairs below (a reverb click: 0; a settings-page rename: 0).

## What is left

`[gap]` A kit installed from npm, with no checkout, sees the kit's own KWB entries only if `CLAUDE_PACKS_KIT` names a checkout: the log is not shipped. `[gap]` 71 logs of the machine use a prose form with no ids; their bugs are not indexed. `[deferred]` The commit of a `kit:` prevention is the commit that closed the KWB row; a project whose lock sits between the fix's landing and the closing commit is told to update when it need not be. `[deferred]` Vector search (above).
