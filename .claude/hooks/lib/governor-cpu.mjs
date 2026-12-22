// The governor's measure of room (KWB-466): free CPU, not the load average. The load average counts runnable and uninterruptible
// threads, so a machine's management and security agents hold it at 14 to 16 on 18 cores with about 5 busy, and a governor that read it
// said "0 cores free" for hours. Busy cores are the non-idle share of every core's time over a short window (os.cpus(), the same on
// macOS, Linux and Windows), cached a few seconds. The load average stays as a brake for real overload: over twice the cores.
//   busyFrom(a, b, cores) -> busy cores or null     sampleBusy() -> busy cores or null     pressure(host) -> { load, busy, brake }
import { cpus } from 'node:os';
/** The window the two samples span, and how long a reading holds. */
export const WINDOW_MS = 250;
export const HOLD_MS = 5_000;
/** The load average over this many times the cores is overload, whatever the CPU says. */
export const BRAKE_TIMES = 2;
/** The cores' times now. */
export function ticksNow() {
    return cpus().reduce((sum, { times }) => ({ idle: sum.idle + times.idle, total: sum.total + times.user + times.nice + times.sys + times.idle + times.irq }), { idle: 0, total: 0 });
}
/** The cores busy between two samples; null when no time passed between them. */
export function busyFrom(a, b, cores) {
    const total = b.total - a.total;
    return total > 0 ? cores * (1 - (b.idle - a.idle) / total) : null;
}
let held = null;
/** The cores busy now, from a window of WINDOW_MS (waited out in this call), held for HOLD_MS; null when the system gives no reading. */
export function sampleBusy(now = Date.now(), cores = cpus().length) {
    if (held !== null && now - held.at < HOLD_MS)
        return held.busy;
    const first = ticksNow();
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, WINDOW_MS);
    held = { at: now, busy: busyFrom(first, ticksNow(), cores) };
    return held.busy;
}
export function pressure(host) {
    const average = host.load();
    const busy = host.busy?.() ?? null;
    if (busy === null)
        return { load: average, average, busy: null, brake: false };
    if (average > BRAKE_TIMES * host.cores)
        return { load: average, average, busy, brake: true };
    return { load: busy, average, busy, brake: false };
}
const tenth = (n) => (Math.round(n * 10) / 10).toFixed(1);
/** What the number is, said in the grant line: the busy cores (the load average beside it, not counted), the brake, or the load average alone. */
export function loadWords(seen, cores) {
    if (seen.busy === null)
        return `load ${tenth(seen.load)} of ${cores}`;
    if (seen.brake)
        return `load average ${tenth(seen.average)} over twice the ${cores} cores (busy ${tenth(seen.busy)})`;
    return `busy ${tenth(seen.busy)} of ${cores} cores (load average ${tenth(seen.average)} not counted)`;
}
