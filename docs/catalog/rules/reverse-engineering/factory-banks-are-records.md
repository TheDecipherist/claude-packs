<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A factory bank lives in the archive, and the library keeps its record: never its bytes, never its names

`factory-banks-are-records`, a rule of the `reverse-engineering` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/reverse-engineering/rules/factory-banks-are-records.md)

A machine's factory bank is another maker's presets. The library had no place for one, so the D-50's bank sat in the archive twice, under the D-50 and the D-550, one file with nothing saying so (KWB-445). The user, 2026-12-19: "add to the library that it can have factory presets as well". `reference-presets-are-statistics-only` says what may leave the bank: counts and ranges, never a patch.

Always do:
- Keep the bank file in the eproms archive, beside the machine's other files, under its own name.
- Record it in the library with `node tools/bank-record.mjs <the archive file> --brand <brand> --model <model>` (the `file-a-factory-bank` skill): its place, size, SHA-256, every archive copy of the same bytes, and the sysex structure. One bank is one record, whichever machines ship it.
- Decode a bank's format in the project that reads it, from the machine's firmware and its MIDI implementation, and write back to the record only aggregates: the patch count, the record layout, counts and ranges per parameter, each with its n.
- Read a bank at run time from the archive where a plug-in plays it (the user's own copy), never from a copy shipped with it.

Never do:
- Commit a bank, a patch body or a patch name to any repository: the library ignores `*.syx`, `library-first` refuses a bank written into it, and `firmware-out-of-git` refuses staging one in a project.
- Write a second record for a bank the library holds under another machine: `bank-record` refuses it and names the record.

## Check
`library-first` refuses a `.syx` written into the library; the library's `tools/bank-record.mjs` refuses a second record of the same bytes (its test plants the refusal off and sees it red), and its record carries no data byte (the test plants a patch name in the data and finds it absent).
