## Fixed

- synth-creator, buildq: a compile or a link (cmake --build, ninja, make, xcodebuild and the like) has its own lane, apart from test runs, so a short rebuild no longer waits behind a test that runs for an hour; compiles queue against each other, and test runs against each other (KWB-662).
- base, the load governor: compiles hold their own slots, each lane up to the budget and both together never past 80 % of the cores; a rebuild of a few steps with no other compile running starts on 2 cores even over the load ceiling, and the watchdog leaves it running for 2 minutes. Test runs are no longer counted as builds in a build's job share (KWB-662).
