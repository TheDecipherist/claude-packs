<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# plan-for-speed

`plan-for-speed`, a skill of the `audio-core` pack. [Every skill](../../../skills.md) | [Its file](../../../../packs/audio-core/skills/plan-for-speed/SKILL.md)

> Use when a hardware rebuild is about to write its first engine source (speed-plan-first refuses it until the plan exists), and again at its first CPU measurement, to decide what is never built and where the speed will come from.

The law is `build-only-what-the-plugin-plays`; the budget is `cpu-worst-case-per-block`'s; every change is held by `optimisations-are-null-tested`. One firmware-run synth went from 36 to 40 % of the block deadline to 12.9 % worst over two days of measured steps (KWB-560). This skill is those steps, judged: what belongs in the design, what waits for the first measurement, and what is decided only by measure.

Always do:
1. **Write the speed plan first** (`docs/speed-plan.md`): every output, input, port, sensor, control surface, display, storage and background job of the machine, one row each, `| part | on the machine | in the plug-in | why |`, with the default fates of `build-only-what-the-plugin-plays`. Read the rear panel, the connections page and the service manual's block diagram; count their parts and the rows.
2. **Then design these in, from the first line** (each one cost a later build a measured step; none needs a measurement to be right):
   - **No output nobody reads.** A headphone, monitor or second output that is the main mix again is never computed (one build: the output stage's 5.5 % of the deadline fell to 3.5 % when the unread headphone path went).
   - **Previews rest.** A screen's background engine (scene shadows, a morph preview, a meter's own render) runs only while it is shown and something sounds; one build's two shadow engines cost three times the engine itself.
   - **Values, not sensors.** A ribbon, pedal, wheel or panel control arrives as the host's value, fed where the firmware reads it; no ADC scan, key matrix or debounce is emulated.
   - **Fixed per rate, computed per rate.** A factor that depends only on a stored rate (an envelope's step, a filter's coefficient) is made when the rate changes, never per pass (one chip core made two `pow` calls a pass and envelope).
   - **Event clocks.** A timer, counter or scheduler in an emulated core jumps to its next event; it does not count every tick (one CPU core's timer: 2.7 to 3.0 % of the deadline fell to 1.6 to 2.0 %).
   - **Cached reads.** A part read twice in a block is read once and its sum used; a mix weight that only moves on an edit is made once a block.
3. **Before any speed change, freeze the golden set**: a fixed list of renders (several voices, held, chord, release, a program change), the firmware's write timeline where there is one, and the bench's output hashes. Every change after it must leave 0 samples different; the compare names the first one that differs. A planted one-sample flip must turn it red.
4. **Measure what ships, and attribute it**: the plug-in's own thread count (one build's bench ran two workers where the plug-in ships one, and measured a spin no user runs), its compile flags, the worst block by the least of several passes, every stage's share summing to the total (`cpu-worst-case-per-block`). Rank the stages by their share before touching any.
5. **On a shared machine, count instructions.** Wall-clock timings at a load of 8 to 15 overlap and cannot find a 6 % rise; instructions retired over a fixed run (a long run less a short one, workers off) repeat within 0.1 % and bisect a regression to its commit.
6. **Then take the ranked list, largest share first, each change on its own commit with its null test:**
   - the chips or the DSP program: translate it to native code where the firmware loads it, with an executable-memory probe in the hosts first (a refused permission must fail cleanly, never kill the host), and a null test of every voice through both paths;
   - the output stage: rearranged so several samples run together, with the arithmetic in the same order (a vectorised sum that added unfused products where the old loop fused them changed 38 of 40 golden files by 6e-11; `std::fma` in the old order made it exact); the two sides as two jobs;
   - the parts spread over cores (`voices-spread-over-cores`), once one thread cannot hold the block.
7. **Keep what measures, drop what does not, and write both down.** A change that measured worse goes back, with its numbers, in the decisions file (one build's worker that slept at once made the callback slower; reading the clock less often made the worst block worse).
8. **Hold it**: an instruction-count or CPU report per landing (`cpu-gate`), so a later sound fix that triples a read is caught the day it lands, not two days on.

Never do:
- Build a part the speed plan gives no `built` or `on demand` row, and then optimise it.
- Change engine code for speed without the golden set frozen first, or keep a change the golden set names.
- Measure a configuration the plug-in does not ship (more threads, other flags, the editor in another state) and call it the plug-in's cost.
- Optimise by approximation while thrown-away work remains: remove it first.

## Output
The speed plan's path and row count, the golden set's place, the stage shares as measured, and the ranked list of changes with each one's measured gain or why it was dropped.
