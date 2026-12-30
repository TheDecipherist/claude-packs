#!/usr/bin/env node
// sync-probe: each rhythm row of design/time.json measured in audio (KWB-625), with the kit's cases and judging and the project's
// renderer. design/time.json "render": ["<command>", "<arg>"] is run with one more argument, the case as JSON
// ({probe, row, division, source, tempo, internalBpm?, locate?, seconds, plant}); it pushes an impulse on the beats through the real
// processor and prints {"onsets": [seconds], "maxStep": n}. A row's "judge" (in the case too) may be "period", "echo" (also
// "dry": [seconds]) or "duration" ("spans": [[start, end]] instead of onsets), and its "tolerance" its own measured lag
// ({"lateClocks", "lateSeconds", "source"}); a long division makes the cases longer (hooks/lib/sync-report.mts, KWB-633). With plant "dead-clock" it ignores the clock, and must then be red.
//   node .claude/tools/sync-probe.mjs <row id> | --all
// Writes build/evidence/sync/sync-<probe>-<key>.json (commit it). 0 every row passed, 1 a row failed, 2 nothing could be run.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { ensureDir, put, readText } from '../hooks/lib/files.mts';
import { isMain } from '../hooks/lib/hook-log.mts';
import { parseJson, toJson } from '../hooks/lib/json.mts';
import { workingKey } from '../hooks/lib/look-key.mts';
import { CASES, PLANT, beatsOf, caseFor, judgeCase, lawOf, reportName } from '../hooks/lib/sync-report.mts';
import type { Case, Law, Measured } from '../hooks/lib/sync-report.mts';
import { MANIFEST, rhythm, strings } from '../hooks/lib/time-manifest.mts';
import type { Destination, TimeManifest } from '../hooks/lib/time-manifest.mts';
import type { Env } from '../hooks/lib/types.d.mts';

export const keyOf = (root: string, env: Env, row: Destination): string => workingKey(root, env, { name: 'sync', reference: '', code: strings(row.files) });

/** One row's cases and its plant, measured; true when every case passed and the plant was red. */
function probeRow(root: string, env: Env, command: readonly string[], row: Destination, log: (line: string) => void): boolean {
  const probe = String(row.probe);
  const divisions = strings(row.divisions);
  const division = divisions.includes('1/8') ? '1/8' : divisions[0] ?? '1/4';
  const beats = beatsOf(division);
  if (beats === null) { log(`RED ${String(row.id)}: "${division}" is no note value`); return false; }
  const [program = '', ...args] = command;
  const law = { judge: row.judge, tolerance: row.tolerance } as Law;
  const run = (base: Case, plant: string | null): string | null => {
    const c = caseFor(base, beats);
    const r = spawnSync(program, [...args, toJson({ probe, row: row.id, division, judge: law.judge ?? 'grid', ...c, plant })], { cwd: root, env: { ...env }, encoding: 'utf8', timeout: 300_000, maxBuffer: 1 << 26 });
    if (r.status !== 0) return `the renderer failed (exit ${r.status ?? 'none'}): ${`${r.stderr}`.trim().slice(-300)}`;
    return judgeCase(c, beats, parseJson<Measured>(r.stdout.trim().split('\n').at(-1) ?? ''), law);
  };
  const cases: Record<string, string> = {};
  for (const c of CASES) cases[c.name] = run(c, null) ?? 'pass';
  // the plant: a renderer deaf to the clock must fail where the tempo differs from its own
  const plantRed = CASES.filter((c) => c.name === 'host90' || c.name === 'host140').every((c) => run(c, PLANT) !== null);
  const verdict = plantRed && Object.values(cases).every((v) => v === 'pass') ? 'pass' : 'fail';
  const key = keyOf(root, env, row);
  const path = join(root, reportName(probe, key));
  ensureDir(dirname(path));
  put(path, `${toJson({ probe, row: row.id, division, law: lawOf(row), code: key, verdict, plantRed, cases }, { pretty: true })}\n`);
  for (const [name, said] of Object.entries(cases)) if (said !== 'pass') log(`RED ${String(row.id)} ${name}: ${said}`);
  if (!plantRed) log(`RED ${String(row.id)}: the planted dead clock was not seen: the renderer passes with no clock`);
  log(`${verdict === 'pass' ? 'GREEN' : 'RED'} ${String(row.id)} (${reportName(probe, key)})`);
  return verdict === 'pass';
}

export function main(args: readonly string[], root: string, env: Env, log: (line: string) => void): number {
  const manifest = parseJson<TimeManifest & { render?: unknown }>(readText(join(root, MANIFEST)) ?? '');
  const command = strings(manifest?.render);
  if (!manifest || !command.length) { log(`sync-probe: ${MANIFEST} needs "render": the command that renders one case and prints its onsets`); return 2; }
  const wanted = rhythm(manifest).filter((r) => args.includes('--all') || args.includes(String(r.id)));
  if (!wanted.length) { log(args.includes('--all') ? 'sync-probe: no rhythm row' : 'usage: node .claude/tools/sync-probe.mjs <row id> | --all'); return args.includes('--all') ? 0 : 2; }
  return wanted.map((row) => probeRow(root, env, command, row, log)).every(Boolean) ? 0 : 1;
}

if (isMain(import.meta.url)) process.exit(main(process.argv.slice(2), process.env['CLAUDE_PROJECT_DIR'] ?? process.cwd(), process.env, (line) => console.log(line)));
