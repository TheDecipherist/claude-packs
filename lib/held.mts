// What a project's installed packs hold and it does not run (KWB-610, KWB-611): a hook or check held back with no answer, a pack
// its configuration should have, and a logged bug's kit prevention that is not on. `doctor` fails on each.
import { readPack, availablePacks } from './packs.mts';
import { resolveConfig } from './configs.mts';
import { readLock } from './manifest.mts';
import { switches } from './switches.mts';
import { SYNTH_CONFIG, synthBecause, synthPacks } from './synth.mts';
import { join } from 'node:path';
import { notRunning } from '../packs/base/hooks/lib/bug-running.mts';
import { parseLog } from '../packs/base/hooks/lib/bug-parse.mts';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { readJson } from '../packs/base/hooks/lib/json.mts';
import { readLayout } from '../packs/base/hooks/lib/layout.mts';

export const LEVEL = '`node .claude/tools/kit.mjs update --all`';

/** The project's configuration; null for one the kit does not have, which is doctor's own finding, not a crash here (KWB-642). */
function configOf(projectDir: string, packs: readonly string[]): ReturnType<typeof resolveConfig>['config'] | null {
  try { return resolveConfig({ named: null, layout: readLayout(projectDir), packs: [...packs] }).config; } catch { return null; }
}

/** The pieces held back that nobody answered for: not enabled, not declined with a reason, not opt-in. */
export function unanswered(projectDir: string): { piece: string; pack: string }[] {
  const lock = readLock(join(projectDir, '.claude'));
  const layout = readLayout(projectDir);
  const stock = new Set(availablePacks());
  const packs = (lock.installed ?? lock.packs).filter((p) => stock.has(p));
  const out = new Set(configOf(projectDir, lock.packs)?.leaveOut ?? []);
  const owner = (piece: string): string => packs.find((p) => readPack(p).name === p && switches(projectDir, [p], layout, { ...lock, packs }).asks.includes(piece)) ?? '';
  return switches(projectDir, packs, layout, { ...lock, packs }).asks.filter((piece) => !out.has(piece)).map((piece) => ({ piece, pack: owner(piece) }));
}

/** The packs the project's configuration comes with that are not installed. */
function missingPacks(projectDir: string): { always: string[]; usual: string[] } {
  const lock = readLock(join(projectDir, '.claude'));
  const have = new Set(lock.installed ?? lock.packs);
  const config = configOf(projectDir, lock.packs);
  if (!config) return { always: [], usual: [] };
  const lacks = (list: readonly string[]): string[] => list.filter((p) => !have.has(p));
  return { always: lacks(config.packs.always), usual: lacks(config.packs.default).filter((p) => !config.packs.always.includes(p)) };
}

/** Each logged bug whose kit prevention does not run here. */
function unprevented(projectDir: string): string[] {
  // the kit's own log names every pack's items, and the kit installs only its own two
  if (readJson<{ name?: string }>(join(projectDir, 'package.json'))?.name === '@thedecipherist/claude-packs') return [];
  const files = readLayout(projectDir).files;
  return ([[files?.['bugs'] ?? 'bugs.md', 'bug'], [files?.['workflowBugs'] ?? 'workflow-bugs.md', 'workflow']] as const).flatMap(([name, kind]) => {
    const file = join(projectDir, name);
    return parseLog(readText(file) ?? '', 'project', file, kind).flatMap((e) => notRunning(e.prevention, projectDir)
      .map((id) => `${name} ${e.id}: the kit prevents it with ${id}, but this project does not run it: ${LEVEL}, or name it in "enable"`));
  });
}

// A synth without the synth configuration or one of its packs (KWB-613).
function synthProblems(projectDir: string): string[] {
  const lock = readLock(join(projectDir, '.claude'));
  const layout = readLayout(projectDir);
  const why = synthBecause(projectDir, layout);
  if (!why) return [];
  const have = new Set(lock.installed ?? lock.packs);
  return [SYNTH_CONFIG, ...synthPacks(layout)].filter((p) => !have.has(p)).map((p) => `a synth (${why}) without ${p}: run update`);
}

/** Each app proof, or part of one, the layout turns off with no reason (KWB-626): everything is owed unless a decision says why not. */
export function proofsOffUnanswered(layout: Record<string, unknown>): string[] {
  const own = layout['appProof'];
  if (own === null || typeof own !== 'object' || Array.isArray(own)) return [];
  const declined = (layout['declined'] ?? {}) as Record<string, unknown>;
  const why = (key: string): boolean => String(declined[key] ?? '').trim() !== '';
  const off: string[] = [];
  for (const [name, set] of Object.entries(own as Record<string, unknown>)) {
    if (set === false) off.push(`appProof.${name}`);
    else if (set !== null && typeof set === 'object' && !Array.isArray(set))
      for (const [part, v] of Object.entries(set as Record<string, unknown>)) if (v === false) off.push(`appProof.${name}.${part}`);
  }
  return off.filter((k) => !why(k)).map((k) => `${k} is false in .claude/layout.json with no reason: say why in "declined": { "${k}": "why" }, or remove it so the proof is owed`);
}

export function heldProblems(projectDir: string, log: (line: string) => void): string[] {
  const { always, usual } = missingPacks(projectDir);
  if (usual.length) log(`  note: this configuration usually takes ${usual.join(', ')} (\`add ${usual.join(' ')}\`)`);
  return [
    ...unanswered(projectDir).map(({ piece, pack }) => `${piece} (pack ${pack}) is held back, so this project does not run it: ${LEVEL} switches it on, or decline it in .claude/layout.json: "declined": { "${piece}": "why" }`),
    ...always.map((p) => `pack ${p} belongs to this configuration and is not installed (run update)`),
    ...unprevented(projectDir),
    ...synthProblems(projectDir),
    ...proofsOffUnanswered(readLayout(projectDir) as unknown as Record<string, unknown>),
  ];
}
