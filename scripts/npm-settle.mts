// The release's publish, settled (KWB-526, after KWB-513): npm accepts a version with a 202 ("Your package is being processed and may
// take a few minutes to become available") and serves it minutes later (17 minutes for 2.1.1, about 12 for 2.1.5). So a publish waits
// for `npm view` to show the version, on a bounded timer; a 409 "previously staged" is the same version already sent by an earlier run,
// waited for the same way; a version still unserved when the timer ends is staged, and running the ship again later finishes it.
// Pure over its three effects (publish, view, wait), so the tests drive it with a fake registry and a fake clock.

export type PublishOutcome = 'sent' | 'staged' | 'failed';
export interface SettleDeps { publish: () => { status: number; output: string }; view: () => string; wait: (ms: number) => void }
export interface SettleOptions { intervalMs: number; limitMs: number }
export const SETTLE: SettleOptions = { intervalMs: 30_000, limitMs: 25 * 60_000 };

/** What `npm publish` did: sent (exit 0), staged (the 409 of a version an earlier run sent and npm still processes), or failed. */
export function publishOutcome(status: number, output: string): PublishOutcome {
  if (status === 0) return 'sent';
  return /previously staged version/i.test(output) ? 'staged' : 'failed';
}

/** Publishes `version` and waits until npm serves it: ok, or why not, in words that say what to do next. */
export function publishAndSettle(version: string, deps: SettleDeps, opts: SettleOptions = SETTLE): { ok: boolean; message: string } {
  const { status, output } = deps.publish();
  const outcome = publishOutcome(status, output);
  if (outcome === 'failed') return { ok: false, message: `npm publish failed (exit ${status}):\n${output.trim().split('\n').slice(-20).join('\n')}` };
  const how = outcome === 'staged' ? `${version} was already staged on npm by an earlier run` : `npm accepted ${version}`;
  for (let waited = 0; ; waited += opts.intervalMs) {
    if (deps.view() === version) return { ok: true, message: `${how}; npm serves it after ${Math.round(waited / 1000)} s` };
    if (waited + opts.intervalMs > opts.limitMs) break;
    deps.wait(opts.intervalMs);
  }
  return { ok: false, message: `${how}, and it is not yet served after ${Math.round(opts.limitMs / 60_000)} minutes (npm is still processing it): run the ship again later; it counts the version published once npm view shows it` };
}

/** A blocking wait for the release's synchronous steps. */
export const sleepSync = (ms: number): void => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
