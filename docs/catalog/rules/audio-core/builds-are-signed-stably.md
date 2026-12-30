<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A macOS build is signed with one stable local identity, never ad-hoc

`builds-are-signed-stably`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/builds-are-signed-stably.md)

A build signed ad-hoc has a new code signature each time, so macOS (TCC) forgets every permission answer: the microphone and the Downloads folder were asked again at every launch of every build.

Always do:
- Sign every macOS app and plugin bundle after it is built with the machine's stable identity: a `POST_BUILD` command that runs `.claude/tools/sign-dev.cmake` with `-DBUNDLE=<the bundle>`.
- Every build on the machine shares one identity, and signing never puts a dialog in front of the user: the script lets `codesign` use the key without asking (`set-key-partition-list`). A dialog per build is a fault, not a thing to answer.
- Make the identity once per machine with `.claude/tools/make-dev-signing.sh`. It writes to the login keychain and asks for the password, so ask the user to run it: `! bash .claude/tools/make-dev-signing.sh`.

Never do:
- Leave a build the user launches ad-hoc signed on a machine that has the identity.
- Run the identity script yourself, or write the certificate or its key into the project.
