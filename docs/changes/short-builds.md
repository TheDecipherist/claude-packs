## Fixed

- synth-creator, buildq: a build of at most 4 compile steps (its dry run) starts at once on up to 2 cores, whatever else runs: it no longer waits for a test run to end when tests hold every slot (KWB-692).
- synth-creator, buildq: a dry run (`ninja -n`, `make -n`) takes no cores and waits for none (KWB-692).
- base, the load governor: no compile waits past 2 minutes for cores; then it takes 2 with every slot held (KWB-692).
- synth-creator, buildq: a compile is no longer held for a quiet machine because the same command once ran long (KWB-692).

## Added

- synth-creator, buildq: `--status` names each job's lane, project and command; a wait that reaches the bound is logged with its cause in `waits.log` beside the governor's state (KWB-692).
