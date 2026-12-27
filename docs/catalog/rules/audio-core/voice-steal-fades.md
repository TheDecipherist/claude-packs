<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# A stolen voice fades out; it is never cut

`voice-steal-fades`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/voice-steal-fades.md)

Always do:
- When every voice is busy, steal by a stated policy (released voices first, then the quietest, then the oldest), and fade the stolen voice over a short fixed ramp (about 1 to 5 ms) before restarting it.
- Reset filter and envelope state cleanly when the voice restarts, after its fade completes.
- Keep the voice count fixed and allocated in `prepareToPlay()`. Stealing never creates a voice.

Never do:
- Restart a sounding voice instantly at full level (a click on every steal).
- Pick the voice to steal by array index alone.

## Check
Test: fill all voices with held notes, play one more, and assert no sample-to-sample jump in the output exceeds the same threshold the smoothing test uses.
