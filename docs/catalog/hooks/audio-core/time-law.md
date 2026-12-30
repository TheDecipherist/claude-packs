<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# time-law

`time-law`, a hook of the `audio-core` pack. [Every hook](../../../hooks.md) | [Its file](../../../../packs/audio-core/hooks/time-law.mts)

Refuses a timed parameter or DSP block with no row in `design/time.json`, and a rhythm block that never takes its tempo from the one clock

time-law (PreToolUse, Write|Edit|Bash): a timed part is built around the DAW's tempo from its first line (KWB-625). The sync rules were installed as text and nothing refused: a synth was built whole with synced delays that never followed the host, an arp deaf to the host's beat and modes that ignored the clock. A write that adds a timed parameter, or gives a DSP file its first time or rate, needs its row in design/time.json; a rhythm row's source takes its tempo from the one clock (core::CoreHost); a timbre row says why; a row's divisions only grow. `--selftest` proves it. A judge on the hook contract: it writes no file.

## When it runs

- PreToolUse, on `Write|Edit|MultiEdit|NotebookEdit|Bash`
