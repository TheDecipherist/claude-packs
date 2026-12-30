## Fixed

- base, git-guard: a push of a branch whose name holds a word such as config is no longer refused as a token stored in a config file (KWB-627)
- base, git-guard: the end-of-session check asks only for a push the guard itself takes; one it would refuse is told to the user instead (KWB-627)

## Added

- base, git-guard: credential.helper store, and an echo, printf, cat or tee of a token into git's config or a credentials file, are refused (KWB-627)
