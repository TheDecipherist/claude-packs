## Fixed

- base `quiet-test`: the Mac focus guard costs close to nothing: one look a second, one `lsappinfo` call while nothing changes, tools spawned by full path (a runner used 70% of a core before) [KWB-583]
- base `quiet-test`: an app a test run brought to the front is sent back again on macOS 27, whose `lsappinfo` words the answer differently [KWB-583]
- global `gnu-shell`: a session's PATH no longer grows by eight entries at every resume, clear and compact; run `npx @thedecipherist/claude-packs global add` to take it [KWB-584]
