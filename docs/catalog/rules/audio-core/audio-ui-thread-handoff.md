<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Audio and UI threads talk only through atomics and lock-free FIFOs

`audio-ui-thread-handoff`, a rule of the `audio-core` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/audio-core/rules/audio-ui-thread-handoff.md)

Always do:
- UI → audio: write plain values to `std::atomic<T>` (with `is_always_lock_free` true), or go through the parameter system.
- Audio → UI (meters, playheads, matrix position, scope data): the audio thread writes atomics or pushes into a pre-sized `juce::AbstractFifo` ring; the message thread polls them, paced to the display (`juce::VBlankAttachment`), and repaints only what changed (`editor-paints-what-changed`).
- Pass complex objects (a rebuilt wavetable, a new route list) by building them on the message thread and handing over a pointer through a lock-free swap or FIFO. Free the old one on the message thread.

- Free or swap what the audio thread reads only after the audio thread has passed a block, known from an epoch counter it advances; never wait without a bound, and never while the audio device is stopped (no block comes): then free at once, or on the next callback.

Never do:
- Call `repaint()`, touch the editor, `getActiveEditor()`, `MessageManager`, `callAsync`, `sendChangeMessage()` or `triggerAsyncUpdate()` from the audio thread. `triggerAsyncUpdate()` posts to the OS message queue when an update isn't already pending, and that path isn't guaranteed lock- or allocation-free.
- Share a `std::vector`, `juce::Array` or `ValueTree` between threads where one side may modify it.

## Check
The realtime-guard hook flags these UI and message calls inside audio-thread bodies. For cross-thread container sharing, use ThreadSanitizer in a debug build (`-fsanitize=thread`), which reports the data race at runtime.
