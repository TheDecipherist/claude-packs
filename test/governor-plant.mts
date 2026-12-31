// The load governor's plants for the tests of its callers (W8.8): jobs in a governor folder, as the governor's own file records them.
// Its own module, so a test of buildq reaches it without every test that reaches kit-cli.mts.
import { join } from 'node:path';
import { put } from '../packs/base/hooks/lib/files.mts';
import { toJson } from '../packs/base/hooks/lib/json.mts';

/** One planted job: who holds it, how many slots, its lane's kind, and what `--status` names. */
export interface Planted { pid: number; slots: number; kind?: string; project?: string; command?: string }

/** The jobs a governor folder holds, in place of what it held. */
export function plantGovernorJobs(governor: string, planted: readonly Planted[]): void {
  const jobs = planted.map(({ pid, slots, kind = 'build', project = '', command = 'planted' }, i) =>
    ({ id: `g-planted-${pid}-${i}`, pid, pgid: null, kind, slots, priority: 0.5, project, start: 0, pausedAt: null, command }));
  put(join(governor, 'jobs.json'), `${toJson({ v: 1, jobs, waiting: [] })}\n`);
}

/** A planted job in a governor folder: `pid` holds `slots`. */
export function plantGovernorJob(governor: string, pid: number, slots: number, kind = 'build'): void {
  plantGovernorJobs(governor, [{ pid, slots, kind }]);
}
