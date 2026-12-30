## Added

- base, lesson checks with an exact fix (`sh-rm-guarded`, `no-crlf-in-scripts`): a Write or Edit only they would refuse is corrected and let through, and the writer is told what changed; anything that needs judgement is still refused [KWB-603]
- The project's CLAUDE.md block gains "Right the first time": the refusals met most often, each with its rule and a passing form, for the hooks and checks installed [KWB-604]
- base, `refusal-watch` hook (on in every project): once a session, the mistakes refused 3 or more times in 7 days with the fix they call for, hooks judged wrong with no log entry, and the unjudged refusals with the command that marks them [KWB-607]
- `logs mark` takes several ids at once [KWB-607]

## Changed

- Rotated logs stay plain for 14 days, then move to `.claude/logs/archive/<month>/`, a gzip per file, checked byte for byte before the plain copy goes; every reader reads both; the kit deletes no log, and `clean` says how to delete archives by hand [KWB-606]

## Optimized

- `logs` reads a rotated log once and keeps its totals: on 800 MB of logs, over two minutes became 4 s, then 1 s [KWB-605]
