<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Before a release the plug-in is crash-tested on every path a host drives it through

`crash-test-the-host-lifecycle`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/crash-test-the-host-lifecycle.md)

A user duplicated a track and the host went down: the new instance got the original's state and was prepared, the patch replay read outside the bank on the main thread, and no test had ever run that order of calls (KWB-570). A crash in a plug-in takes the whole session with it.

Always do:
- Run every case below before a release, each in a fresh process, each built with AddressSanitizer and UndefinedBehaviorSanitizer and the standard library's hardened mode. Pass: exit 0, no sanitizer report, every output sample finite and within a sane peak.

  | case | what the host does |
  |---|---|
  | `duplicate` | `getStateInformation` from an instance that is playing, a new instance, `setStateInformation`, `prepareToPlay`, `processBlock`, while the original goes on processing |
  | `reload` | save and reload the state of every load source: a factory patch, a patch from outside the bank, an edited one, the empty first run; each with the state set before and after `prepareToPlay` |
  | `prepare` | prepare and release again and again at changing rates and block sizes (`prepare-is-repeatable`), with a state load between |
  | `hostile-state` | empty, truncated at every length class, random bytes, every older version's state (`session-blob-append-only`, `state-load-versioned-and-safe`), then prepare and process |
  | `editor` | open and close many times, opened before and after prepare, closed while a load is pending (`editor-destruction-order`, `editor-gate-runs-in-a-fresh-process`) |
  | `instances` | several instances at once, each on its own thread, where the format allows |

- Run Tracktion's `pluginval` at strictness 10 on the built VST3 and AU. Where it is not installed, the report says so and why.
- See every case fail once on a planted fault (the `duplicate` case planted with an out-of-range read), and write it all to `build/evidence/crash.json` for the code as it stands.

Never do:
- Skip a case or `pluginval` silently, run two cases in one process, or release on a run without the sanitizers.
- Prove the duplicate path by testing save and load apart from `prepareToPlay`: the crash is in the order of the calls.

## Check
The `crash-test` skill builds the gate. `crash-gate` refuses a plug-in project's landing of changed code, its `v*` tag and its `gh release create` without a fresh passing report. A project installed before it gets the hook when its `layout.json` `"enable"` names `crash-gate`.
