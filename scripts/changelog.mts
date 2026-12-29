// The CHANGELOG a user reads (KWB-574). Each kit branch states what a user of the kit gets in docs/changes/<topic>.md, under the
// headings below, one line a change; `npm run ship` writes those lines under the release's version and removes the files; the README
// shows the last releases, generated from CHANGELOG.md by `node scripts/counts.mts`. Judged in test/unit/changelog.test.mts.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { gitLines } from '../packs/base/hooks/lib/git-run.mts';
import type { Env } from '../packs/base/hooks/lib/types.d.mts';
import { BLOB, between } from './counts-book.mts';

export const CHANGES_DIR = 'docs/changes';
export const HEADINGS = ['Added', 'Changed', 'Fixed', 'Optimized', 'Removed'] as const;
export type Heading = (typeof HEADINGS)[number];
export type Changes = Record<Heading, string[]>;
/** What a branch is told when it states nothing. */
export const HOW = `write ${CHANGES_DIR}/<topic>.md and commit it: "## Added", "## Changed", "## Fixed", "## Optimized" or "## Removed", `
  + 'each followed by "- " lines saying what a user of the kit gets (the pack, the item, the KWB number in brackets)';

const SHOWN = 5;
const none = (): Changes => ({ Added: [], Changed: [], Fixed: [], Optimized: [], Removed: [] });
const isHeading = (name: string): name is Heading => (HEADINGS as readonly string[]).includes(name);

/** The changes a text states. Strict for a branch's own file; `lenient` reads an older CHANGELOG section, whose bare lines are changes. */
export function readChanges(text: string, file: string, lenient = false): { changes: Changes; problems: string[] } {
  const changes = none();
  const problems: string[] = [];
  let at: Heading | null = lenient ? 'Changed' : null;
  for (const line of text.split('\n').map((l) => l.trimEnd())) {
    const head = /^#{2,3} (.+)$/.exec(line);
    if (head) {
      const name = head[1] ?? '';
      if (isHeading(name)) at = name;
      else problems.push(`${file}: unknown heading "${name}"`);
    } else if (line === '' || (lenient && line.startsWith('- **Faults named:**'))) continue;
    else if (!lenient && !line.startsWith('- ')) problems.push(`${file}: "${line}" is not a "- " line`);
    else if (at === null) problems.push(`${file}: "${line}" is under no heading`);
    else {
      if (!lenient && /[^\x20-\x7e]/.test(line)) problems.push(`${file}: "${line}" holds a character that is not ASCII`);
      changes[at].push(line.replace(/^- /, ''));
    }
  }
  if (!lenient && problems.length === 0 && HEADINGS.every((h) => changes[h].length === 0)) problems.push(`${file}: it states no change`);
  return { changes, problems };
}

/** The section of a version, unreleased until the release dates it: the files' lines (name, text), then those of the older sections
 *  taken in, under one heading each. Throws when there is no line, or a file is not in the form. */
export function releaseDraft(version: string, branch: string, files: readonly (readonly [string, string])[], folded: readonly string[]): string {
  const read = [...files.map(([name, text]) => readChanges(text, name)), ...folded.map((body) => readChanges(body, 'CHANGELOG.md', true))];
  const problems = read.flatMap((r) => r.problems);
  if (problems.length > 0) throw new Error(problems.join('\n'));
  const parts = HEADINGS.flatMap((h) => {
    const lines = [...new Set(read.flatMap((r) => r.changes[h]))];
    return lines.length === 0 ? [] : [`### ${h}`, '', ...lines.map((l) => `- ${l}`), ''];
  });
  if (parts.length === 0) throw new Error(`this release states no change: ${HOW}`);
  return [`## ${version} (unreleased: ${branch})`, '', ...parts].join('\n');
}

/** The change files waiting for a release, from the kit's root. */
export function changesFiles(root: string): string[] {
  const dir = join(root, CHANGES_DIR);
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => `${CHANGES_DIR}/${f}`) : [];
}

/** The change files this branch added or edited since it left the trunk. */
export const statedBy = (root: string, trunk: string, env: Env): string[] =>
  [...gitLines(['diff', '--name-only', '--diff-filter=AM', `${trunk}...HEAD`, '--', CHANGES_DIR], { cwd: root, env })].filter((p) => p.endsWith('.md'));

/** Why a branch may not release: it states no change. A section its CHANGELOG has and the trunk's lacks is one already written. */
export function unstated(own: readonly string[], changelog: string, trunkChangelog: string): string {
  const heads = (text: string): string[] => [...text.matchAll(/^## (\d+\.\d+\.\d+)/gm)].map((m) => m[1] ?? '');
  const there = new Set(heads(trunkChangelog));
  return own.length > 0 || heads(changelog).some((v) => !there.has(v)) ? '' : 'this branch states no change';
}

/** The README's block: the last dated releases, one line a change. */
export function readmeChangelog(changelog: string, shown = SHOWN): string {
  const releases = changelog.split(/^(?=## )/m).flatMap((section) => {
    const head = /^## (\d+\.\d+\.\d+) \((\d{4}-\d{2}-\d{2})\)/.exec(section);
    if (!head) return [];
    const { changes } = readChanges(section.slice(section.indexOf('\n') + 1), 'CHANGELOG.md', true);
    const lines = HEADINGS.flatMap((h) => changes[h].map((l) => `- ${h}: ${l}`));
    return [[`**${head[1]}** (${head[2]})`, '', ...lines].join('\n')];
  }).slice(0, shown);
  return [...releases, `Every release: [CHANGELOG.md](${BLOB}CHANGELOG.md).`].join('\n\n');
}

/** Why the README's block is not the CHANGELOG's, if it is not; a README with no markers has no block to differ. */
export function readmeDrift(root: string): string[] {
  const readme = readText(join(root, 'README.md')) ?? '';
  const made = between(readme, 'changelog', readmeChangelog(readText(join(root, 'CHANGELOG.md')) ?? ''));
  return made === null || made === readme ? [] : ['README.md\'s changelog is not what CHANGELOG.md holds: run node scripts/counts.mts'];
}
