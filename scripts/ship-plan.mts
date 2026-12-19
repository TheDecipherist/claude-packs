// The pure parts of `npm run ship` (KWB-455): the last release tag, the CHANGELOG draft a ship writes from the commits since it, the
// command line, and which steps of a ship are still to do. No git, npm or GitHub: judged in test/unit/ship.test.mts.
import { KINDS, type Kind } from './release-version.mts';

export interface ShipOptions { root: string; kind: Kind; dryRun: boolean; date: string; projects: boolean }

/** The highest plain vX.Y.Z tag, or null when there is none. */
export function lastTag(tags: readonly string[]): string | null {
  const parsed = tags.flatMap((t) => { const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(t.trim()); return m ? [{ t: t.trim(), n: [Number(m[1]), Number(m[2]), Number(m[3])] }] : []; });
  parsed.sort((a, b) => (a.n[0] ?? 0) - (b.n[0] ?? 0) || (a.n[1] ?? 0) - (b.n[1] ?? 0) || (a.n[2] ?? 0) - (b.n[2] ?? 0));
  return parsed.at(-1)?.t ?? null;
}

const OWN = /^(release \d|Merge |ship \d)|\bin progress\b|logged before the fix/i;
const SHORT = 110;
const MAX_BULLETS = 10;

/** One line of a commit subject: the part before its first sentence end or parenthesis, at most SHORT characters, cut at a word. */
export function shortSubject(subject: string): string {
  const first = subject.split(/\.\s|\s\(/)[0]?.trim() ?? '';
  if (first.length <= SHORT) return first;
  return `${first.slice(0, first.lastIndexOf(' ', SHORT) > 0 ? first.lastIndexOf(' ', SHORT) : SHORT)} ...`;
}

/** The KWB ids a list of subjects names, each once, in number order. */
export function kwbIds(subjects: readonly string[]): string[] {
  const ids = new Set(subjects.flatMap((s) => s.match(/KWB-\d+/g) ?? []));
  return [...ids].sort((a, b) => Number(a.slice(4)) - Number(b.slice(4)));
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

/** The draft CHANGELOG section for a version: the faults named, the sections of unpublished versions taken in (`folded`, their bodies),
 *  then one short line per commit that those do not already cover (release, merge, work-in-progress and logged-before-the-fix commits
 *  left out). A person reads and edits it before the next release; the ship fills it so a release is never held up for want of one. */
export function changelogDraft(version: string, branch: string, subjects: readonly string[], folded: readonly string[] = []): string {
  const own = subjects.filter((s) => s.trim() !== '' && !OWN.test(s));
  if (own.length === 0 && folded.length === 0) throw new Error('no commits since the last release: there is nothing to ship');
  const taken = folded.join('\n');
  const uncovered = own.filter((s) => { const ids = kwbIds([s]); return ids.length === 0 || ids.some((id) => !taken.includes(id)); });
  const ids = kwbIds([...own, taken]);
  const lines = [...new Set(uncovered.map(shortSubject))];
  const shown = lines.slice(0, MAX_BULLETS).map((l) => `- ${l}`);
  const more = lines.length > MAX_BULLETS ? [`- and ${lines.length - MAX_BULLETS} more commits.`] : [];
  return [`## ${version} (unreleased: ${branch})`, '', ...(ids.length ? [`- **Faults named:** ${ids.join(', ')}.`] : []), ...(folded.length ? [folded.join('\n'), ''] : []), ...shown, ...more, ''].join('\n');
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
