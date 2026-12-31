## Added

- synth-creator, fast-form-owed: a call, test or measurement past five minutes is named by time-guard and the turn's end asks for a bug entry naming it with its fast form (KWB-644)
- synth-creator: a measurement run again over unchanged inputs is flagged and owes a cache key (KWB-645)

## Fixed

- reverse-engineering: doctor's recordings check reads only what configures a gate (CMake files, the scripts under test and tool folders, package.json, the layout), never a log or evidence of a past run, which made doctor and update exit 1 (KWB-647)
