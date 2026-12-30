// The time manifest and its first probe (KWB-625): a new audio project is written both at init, and doctor fails one without them,
// so sync is there before the first timed part is.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { put, readText } from '../packs/base/hooks/lib/files.mts';
import { parseJson, toJson } from '../packs/base/hooks/lib/json.mts';
import { MANIFEST, manifestFaults, strings } from '../packs/audio-core/hooks/lib/time-manifest.mts';
import type { TimeManifest } from '../packs/audio-core/hooks/lib/time-manifest.mts';
import type { Logger } from '../packs/base/hooks/lib/types.d.mts';
import { readLayout } from '../packs/base/hooks/lib/layout.mts';

// the probe goes in the project's own test folder (KWB-627): its layout's tests, else its probes, else tests/
export const probeOf = (projectDir: string): string => {
  const folders = readLayout(projectDir).folders ?? {};
  const root = (folders['tests']?.path ?? folders['probes']?.path ?? 'tests').replace(/\/+$/, '');
  return `${root}/sync/render_case.py`;
};
const STUB = `#!/usr/bin/env python3
"""The sync probe's renderer. untrusted: none (no model calls).

sync-probe runs this once a case, with the case as JSON in the last argument (probe, row, division, source, tempo, internalBpm,
locate, seconds, plant). Run the real processor under that clock, push an impulse on each beat, and print one line of JSON:
{"onsets": [seconds of each timed event measured in the audio], "maxStep": the largest jump between two samples}.
With plant "dead-clock" ignore the clock, so the probe proves it can fail.
"""
import sys

sys.exit("sync probe not built yet: render the case through the real processor (see the docstring)")
`;

export function seedTimeManifest(projectDir: string, log: Logger): void {
  const manifest = join(projectDir, MANIFEST);
  if (existsSync(manifest)) return;
  const probe = probeOf(projectDir);
  put(manifest, `${toJson({ render: ['python3', probe], destinations: [] }, { pretty: true })}\n`);
  if (!existsSync(join(projectDir, probe))) put(join(projectDir, probe), STUB);
  log(`  sync is built in: wrote ${MANIFEST} (a row for every timed part) and its first probe, ${probe}`);
}

export function timeProblems(projectDir: string, packs: readonly string[]): string[] {
  if (!packs.includes('audio-core')) return [];
  const text = readText(join(projectDir, MANIFEST));
  if (text === null) return [`${MANIFEST} is missing: an audio project keeps a row for every timed part from its first commit (rule every-time-control-syncs)`];
  const manifest = parseJson<TimeManifest & { render?: unknown }>(text);
  const said = manifestFaults(manifest);
  const command = strings(manifest?.render);
  const script = command.find((w) => /\.(?:py|mjs|js|mts|sh)$/.test(w));
  if (!command.length || (script && !existsSync(join(projectDir, script)))) said.push(`${MANIFEST} names no sync probe that is there ("render")`);
  return said;
}
