// The pure parts of `npm run ship` (KWB-455): the last release tag, where the CHANGELOG section a ship writes (scripts/changelog.mts)
// goes, the command line, and which steps of a ship are still to do. No git, npm or GitHub: judged in test/unit/ship.test.mts.
import { KINDS, type Kind } from './release-version.mts';

export interface ShipOptions { root: string; kind: Kind; dryRun: boolean; date: string; projects: boolean }

/** The highest plain vX.Y.Z tag, or null when there is none. */
export function lastTag(tags: readonly string[]): string | null {
  const parsed = tags.flatMap((t) => { const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(t.trim()); return m ? [{ t: t.trim(), n: [Number(m[1]), Number(m[2]), Number(m[3])] }] : []; });
  parsed.sort((a, b) => (a.n[0] ?? 0) - (b.n[0] ?? 0) || (a.n[1] ?? 0) - (b.n[1] ?? 0) || (a.n[2] ?? 0) - (b.n[2] ?? 0));
  return parsed.at(-1)?.t ?? null;
}

const numbers = (v: string): number[] => v.split('.').map(Number);
const above = (a: string, b: string): boolean => { const [x, y] = [numbers(a), numbers(b)]; for (let i = 0; i < 3; i += 1) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); return false; };

/** The versions of the CHANGELOG's sections that were never released: above the last tag, with no tag of their own, and not the
 *  version being shipped. Main carries them when a branch bumped the version and landed without publishing; the ship takes them into
 *  its release, so they are neither skipped nor published twice. */
export function unpublishedSections(changelog: string, tags: readonly string[], target: string): string[] {
  const last = lastTag(tags)?.slice(1) ?? '0.0.0';
  const versions = [...changelog.matchAll(/^## (\d+\.\d+\.\d+)(?:\s|$)/gm)].map((m) => m[1] ?? '');
  return versions.filter((v) => v !== target && above(v, last) && !tags.includes(`v${v}`)).reverse();
}

/** The CHANGELOG without the sections of `versions`, and their bodies (oldest first), to be written again under the release. */
export function foldSections(changelog: string, versions: readonly string[]): { text: string; bodies: string[] } {
  const lines = changelog.split('\n');
  const bodies: string[] = [];
  let kept = lines;
  for (const v of versions) {
    const start = kept.findIndex((l) => new RegExp(`^## ${v.replace(/\./g, '\\.')}(\\s|$)`).test(l));
    if (start === -1) continue;
    const next = kept.findIndex((l, i) => i > start && l.startsWith('## '));
    bodies.push(kept.slice(start + 1, next === -1 ? undefined : next).join('\n').trim());
    kept = [...kept.slice(0, start), ...(next === -1 ? [] : kept.slice(next))];
  }
  return { text: kept.join('\n'), bodies: bodies.filter((b) => b !== '') };
}

/** The CHANGELOG with the draft put above the newest section, or unchanged when the version already has a section of any kind. */
export function withDraft(changelog: string, version: string, draft: string): { text: string; changed: boolean } {
  const has = new RegExp(`^## ${version.replace(/\./g, '\\.')}(\\s|$)`, 'm').test(changelog);
  if (has) return { text: changelog, changed: false };
  const at = changelog.search(/^## /m);
  if (at === -1) return { text: `${changelog.trimEnd()}\n\n${draft}`, changed: true };
  return { text: `${changelog.slice(0, at)}${draft}\n${changelog.slice(at)}`, changed: true };
}

export type ShipStepId = 'lock' | 'merge' | 'draft' | 'release' | 'prove';
export interface ShipState { trunkInBranch: boolean; sectionPresent: boolean; landed: boolean }

/** The steps of a ship that are still to do: a stopped ship is finished by running it again. The release's own steps (gate, bump,
 *  generators, landing, publish, tag, GitHub release) skip themselves; here are the ones the ship adds around it. */
export function shipTodo(s: ShipState): ShipStepId[] {
  return [
    ...(s.landed ? [] : (['lock'] as const)),
    ...(s.trunkInBranch || s.landed ? [] : (['merge'] as const)),
    ...(s.sectionPresent || s.landed ? [] : (['draft'] as const)),
    'release', 'prove',
  ];
}

/** The ship's command line, or why it gives none. */
export function parseShipArgs(argv: readonly string[], root: string, now: Date): ShipOptions | string {
  const rest = argv.filter((a) => a !== '--dry-run' && a !== '--no-projects');
  const named = rest.filter((a) => a.startsWith('--') && a !== '--root' && rest[rest.indexOf(a) - 1] !== '--root');
  const kinds = named.map((a) => a.slice(2)).filter((k): k is Kind => (KINDS as readonly string[]).includes(k));
  const unknown = named.filter((a) => !(KINDS as readonly string[]).includes(a.slice(2)));
  if (unknown.length > 0) return `unknown option ${unknown.join(' ')}: usage: npm run ship -- [--minor|--major] [--dry-run] [--no-projects] [--root <dir>]`;
  if (kinds.length > 1) return `one kind of release, not ${kinds.join(' and ')}`;
  const at = argv.indexOf('--root');
  if (at !== -1 && !argv[at + 1]) return '--root needs a folder';
  return { root: at === -1 ? root : argv[at + 1] ?? root, kind: kinds[0] ?? 'patch', dryRun: argv.includes('--dry-run'), date: now.toISOString().slice(0, 10), projects: !argv.includes('--no-projects') };
}
