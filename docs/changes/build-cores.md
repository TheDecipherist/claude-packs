## Fixed

- synth-creator, `buildq`: each running build is handed its share of the cores, (cores - 1) / builds running, never over its grant, on its command line (`--parallel`, `-j`) and in its environment, and says the count; a lower count the command names stays (KWB-582).
- synth-creator, `buildq`: a long test run (CTest's recorded time, or what the same command took last time) waits until the load is under half the governor's ceiling and says why (KWB-582).
- base and synth-creator, skills `load` and `build-through-the-queue`: a line on the job share and the held long run (KWB-582).
