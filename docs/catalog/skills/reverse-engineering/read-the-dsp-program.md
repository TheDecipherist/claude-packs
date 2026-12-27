<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# read-the-dsp-program

`read-the-dsp-program`, a skill of the `reverse-engineering` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/reverse-engineering/skills/read-the-dsp-program/SKILL.md)

> Use when a DSP program must be found, carved or read, when a host-interface register block or program-download loop appears in the firmware, or when an effect structure is decided.

A host-only reading of a value is provisional. The DSP that consumes the word fixes its unit, and the program fixes the structure.

Always do:
1. Look for the loader, not a second EPROM: a host-interface register block at a stride, a word-write routine, the loop's source pointer and terminator, and the size against the program RAM. Find the download path on the schematic and identify the chips by their transfer protocol.
2. Carve the images by the family's bootstrap signature (length and start before the first words), with one generic carver rather than one per image. Split a DSP container into records before decoding; a threaded-code engine reads as records of calls.
3. Calibrate the host-to-DSP word convention on slots known elsewhere (slot = er1/2^31; a fractional MAC does not double).
4. Let the consumer fix the unit: when the DSP squares the LFO rate word, the host-only law is provisional until it matches.
5. Tell allpass from comb by the feedback sign and the feedforward add. A driver with no conditionals means the routing is data.
6. Read (pointer, mask) pairs as circular-buffer registers: they are the audio memory map.
7. Check a recovered coefficient table's frequency response and its axis order before using it.
8. Read a modulo register as a buffer size, prove the constant between a host slot id and its DSP X address once, treat a section that runs every Nth sample as control rate, read a run of 6-tap MACs as a band-limited edge kernel, and align version diffs on invariant counts.
9. Where the machine is one DSP program in flash with no host half, disassemble the flash directly and use the OS versions with the sysex spec as the diff chain.
10. When an operand's role is in doubt, read it by a same-shaped sibling block whose roles are plain (a register multiplied by itself is a square, `x:(r0)+` is the increment), and re-derive any law that rested on the other reading.

Never do:
- Fix a unit from the host code alone.
- Decode a container before it is split into records.
