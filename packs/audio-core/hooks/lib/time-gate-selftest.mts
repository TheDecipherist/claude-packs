// time-gate's cases: a release with no manifest, an unmeasured row, a report without its plant, a fresh one, and code that moved.
import { join } from 'node:path';
import { gitRun } from './git-run.mts';
import { toJson } from './json.mts';
import { codeKey } from './look-key.mts';
import { put, runHook, scratchProject, verdicts } from './selftest.mts';
import { CASES, reportName } from './sync-report.mts';
import { MANIFEST } from './time-manifest.mts';
import type { VerdictRow } from './types.d.mts';

export function selftest(hookFile: string): number {
  const row = { id: 'delay.time', kind: 'rhythm', sync: ['host', 'internal', 'midi'], divisions: ['1/8'], default: 'synced', probe: 'delay', files: ['src/delay.cpp'] };
  const dir = scratchProject({ 'src/delay.cpp': 'x\n' });
  const run = (...args: string[]): string => gitRun(args, { cwd: dir, env: process.env }).stdout.trim();
  const commit = (): void => { run('add', '-A'); run('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'x'); };
  run('init', '-q', '-b', 'main');
  commit();
  const release = (): number => runHook(hookFile, dir, { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'gh release create v1' } }).status ?? -1;
  const bare = release();
  put(join(dir, MANIFEST), toJson({ destinations: [row] }));
  commit();
  const unmeasured = release();
  const key = codeKey(dir, process.env, { name: 'sync', reference: '', code: row.files }, 'HEAD');
  const cases = Object.fromEntries(CASES.map((c) => [c.name, 'pass']));
  put(join(dir, reportName('delay', key)), toJson({ probe: 'delay', code: key, verdict: 'pass', plantRed: false, cases }));
  commit();
  const unplanted = release();
  put(join(dir, reportName('delay', key)), toJson({ probe: 'delay', code: key, verdict: 'pass', plantRed: true, cases }));
  commit();
  const proved = release();
  put(join(dir, 'src/delay.cpp'), 'y\n');
  commit();
  const stale = release();
  const rows: VerdictRow[] = [
    ['a release with no manifest', bare, 2],
    ['a rhythm row never measured', unmeasured, 2],
    ['a report whose plant was not seen', unplanted, 2],
    ['a fresh passing report', proved, 0],
    ['the code moved after the report', stale, 2],
  ];
  return verdicts('time-gate', rows);
}
