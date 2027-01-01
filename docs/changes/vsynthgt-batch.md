## Fixed

- base: a shell heredoc whose closing line is the command's last no longer loops until the memory is gone, which `parallel-waits` reported as a crashed worker and then let the call through [KWB-700].
- base: a hook worker that dies now says why in its crash [KWB-700].
- base: `parallel-waits` judges a `ctest` only where it runs tests, so `ctest --version` passes [KWB-699].
- cpp: `ctest-reach` no longer fails with "unknown target" when a test is handed a source file that CMake re-reads [KWB-698].
- reverse-engineering: `emulator-in-the-library` no longer reads a tool run by its path as where a core is written [KWB-697].
- base: `worktree add` holds a worktree another agent's call named in the last 30 minutes, by its path or as `../<name>` [KWB-696].
