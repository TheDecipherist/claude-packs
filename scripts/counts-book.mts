// The kit's front page and its detail pages, as one book (KWB-527). The registry keeps at most 64 KB of a README, and npmjs.com shows none
// at all past it: 2.1.4 to 2.1.7 published a README of 115 to 125 KB and the package page said "This package does not have a README". So
// the README keeps what a newcomer reads first, with every link absolute (npm resolves no relative path), and the long tables live on
// pages under docs/. Each generated block lives between its markers on whichever page holds them, found on exactly one; the lists of
// every skill, rule, check and hook are pages written whole, and the README shows their counts with a link to each.
import { join } from 'node:path';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { totals } from './counts-facts.mts';
import { byPack, itemPage, itemsOf, KINDS, type Kind } from './counts-new.mts';

/** The pages that hold hand-written text and generated blocks, the README first. */
export const BOOK = ['README.md', 'docs/whats-new.md', 'docs/packs.md', 'docs/commands.md', 'docs/hooks.md', 'docs/using.md'] as const;
export type BookPage = (typeof BOOK)[number];
/** The pages written whole, one per kind the packs hold. */
export const CATALOG = { skills: 'docs/skills.md', rules: 'docs/rules.md', checks: 'docs/checks.md' } as const satisfies Partial<Record<Kind, string>>;
export type CatalogPage = (typeof CATALOG)[keyof typeof CATALOG];
/** Where a README link points: npm shows the README with no repository around it, so every link is a whole URL. */
export const BLOB = 'https://github.com/TheDecipherist/claude-packs/blob/main/';

const marks = (name: string): [string, string] => [`<!-- generated:${name}:start -->`, `<!-- generated:${name}:end -->`];

/** A text with what lies between a pair of markers replaced; null when the markers are not both there, in order. */
export function between(text: string, name: string, body: string): string | null {
  const [open, close] = marks(name);
  const from = text.indexOf(open);
  const to = text.indexOf(close);
  return from < 0 || to < from ? null : `${text.slice(0, from + open.length)}\n${body}\n${text.slice(to)}`;
}

/** The book with each block written on the one page that holds its markers; a block on no page, or on two, is an error. */
export function writeBlocks(pages: Record<BookPage, string>, bodies: readonly (readonly [string, string])[], errors: string[]): Record<BookPage, string> {
  const out = { ...pages };
  for (const [name, body] of bodies) {
    const holders = BOOK.filter((p) => out[p].includes(marks(name)[0]));
    if (holders.length !== 1) {
      errors.push(holders.length === 0 ? `no ${marks(name).join(' ... ')} markers on any of ${BOOK.join(', ')}` : `the ${name} markers are on ${holders.join(' and ')}: one page holds a block`);
      continue;
    }
    const page = holders[0] as BookPage;
    const next = between(out[page], name, body);
    if (next === null) errors.push(`${page}: the ${name} markers are out of order`);
    else out[page] = next;
  }
  return out;
}

/** A catalogue page: every item of a kind, by pack, each with the line from its own file and a link to its own page. */
export function catalogPage(root: string, kind: keyof typeof CATALOG): string {
  const items = itemsOf(root, kind, () => '');
  const packs = new Set(items.map((i) => i.pack)).size;
  const title = KINDS[kind][0]?.toUpperCase() + KINDS[kind].slice(1);
  return [`# ${title}`, '', `Part of the [claude-packs README](../README.md). Written by \`node scripts/counts.mts\` from the packs: ${items.length} ${KINDS[kind]} in ${packs} packs.`,
    ...byPack(items, (i) => itemPage(kind, i).replace(/^docs\//, '')), ''].join('\n');
}

/** Every hook the packs register, by pack, for the hooks page. */
export function allHooksBlock(root: string, describe: (hook: string) => string): string {
  const items = itemsOf(root, 'hooks', describe);
  return [`${items.length} hooks in ${new Set(items.map((i) => i.pack)).size} packs.`, ...byPack(items, (i) => itemPage('hooks', i).replace(/^docs\//, ''))].join('\n');
}

/** The README's counts, each with a link to its page. */
export function insideBlock(root: string): string {
  const n = totals(root);
  return [
    `${n.packs} packs hold ${n.rules} rules, ${n.checks} lesson checks, ${n.hooks} hooks and ${n.skills} skills, with ${n.configurations} configurations to start a project from.`,
    '',
    `- **${n.rules} rules**: how this kind of project is done, read by Claude in every session. [Every rule, each on its own page](${BLOB}${CATALOG.rules})`,
    `- **${n.checks} lesson checks**: patterns that refuse an edit bringing back a bug the house already met. [Every check, each on its own page](${BLOB}${CATALOG.checks})`,
    `- **${n.hooks} hooks**: code that runs on Claude's tool calls and refuses a bad write before it reaches the disk. [Every hook, each on its own page](${BLOB}docs/hooks.md#every-hook)`,
    `- **${n.skills} skills**: step-by-step procedures Claude loads for one job. [Every skill, each on its own page](${BLOB}${CATALOG.skills})`,
    `- **${n.packs} packs**: the bundles that carry them. [Every pack, configuration and preset](${BLOB}docs/packs.md)`,
  ].join('\n');
}

/** The book's pages as they stand on disk. */
export function readBook(root: string): Record<BookPage, string> {
  return Object.fromEntries(BOOK.map((p) => [p, readText(join(root, p)) ?? ''])) as Record<BookPage, string>;
}
