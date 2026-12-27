<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# measure-an-envelope

`measure-an-envelope`, a skill of the `sound-design` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/sound-design/skills/measure-an-envelope/SKILL.md)

> Use when an envelope's stages, a filter sweep's timing or a note's onset are to be read from renders, or when an arp's onsets are counted.

A threshold on level finds a quiet note late and a loud one early. The rise and the crossings do not move with level.

Always do:
1. Frame the render at 20 ms and read the stages from the frames: level for an amplitude envelope, the spectral centroid for a filter envelope.
2. Take the attack as the first crossing of half the sustained level, never the time of the peak.
3. Find an onset by the rise of the signal, not by a level threshold. Test it on the softest signal the machine makes.
4. For an arp, give the onset detector a 30 ms refractory period, and put the test note well inside one frame.
5. When a table scan fails to give a pattern's rhythm, read it from a held note.
6. Write the stage times as measured values with the frame size beside them.
7. Never assume a curve for a plugin's times or rates: measure it. Measure on the band around a high note so a demo's noise bursts drop out, and take the median of three takes started at different moments.

Never do:
- Read an attack from the peak time, or an onset from a fixed level.
- Test the detector on a loud note only.
