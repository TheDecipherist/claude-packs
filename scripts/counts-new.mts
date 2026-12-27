// The README's "new since the last release" lists: every pack, hook, rule, check and skill the kit holds that the release named in
// scripts/shipped-1.8.2.json did not, each with one line from its own file, so the list cannot drift from the packs. A thing that moved
// to another pack under the same name is not new. At the next major release the file is written again from that release's tag.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isDir, readText } from '../packs/base/hooks/lib/files.mts';
import { readJson } from '../packs/base/hooks/lib/json.mts';
import { hooksOf, packNames } from './counts-facts.mts';

export const KINDS = { hooks: 'hooks', rules: 'rules', checks: 'lesson checks', skills: 'skills' } as const;
export type Kind = keyof typeof KINDS;
const KIND_NAMES = Object.keys(KINDS) as Kind[];
/** What a release shipped, by bare name, and the one line for each new hook outside base (base's is in the README's hook table). */
interface Shipped extends Record<Kind | 'packs', readonly string[]> { version: string; describe: Readonly<Record<string, string>> }
const SHIPPED_FILE = 'scripts/shipped-1.8.2.json';

export interface NewItem { pack: string; name: string; what: string }
interface Place { root: string; pack: string; dir: string; describe: (hook: string) => string }

const firstSentence = (text: string): string => (/^.*?[.;:](?=\s|$)/s.exec(text)?.[0] ?? text).replace(/[.;:]$/, '').replace(/\s+/g, ' ').trim();
const titleOf = (md: string): string => /^# (?!concepts:|hook:)(.+)$/m.exec(md.replace(/^---\n.*?\n---\n/s, ''))?.[1]?.trim() ?? '';
const descriptionOf = (md: string): string => firstSentence((/^description:\s*(.+)$/m.exec(md)?.[1] ?? '').replace(/^["']|["']$/g, ''));
const namesIn = (dir: string, ending: string): string[] => (isDir(dir) ? readdirSync(dir).filter((f) => f.endsWith(ending) && !f.startsWith('.')).map((f) => f.slice(0, f.length - ending.length)).sort() : []);

/** Every item of a kind one pack holds, with its line. */
const ITEMS: Readonly<Record<Kind, (at: Place) => Omit<NewItem, 'pack'>[]>> = {
  hooks: ({ root, pack, describe }) => hooksOf(root, pack).map(({ name }) => ({ name, what: describe(name) })),
  rules: ({ dir }) => namesIn(dir, '.md').map((name) => ({ name, what: titleOf(readText(join(dir, `${name}.md`)) ?? '') })),
  checks: ({ dir }) => namesIn(dir, '.json').map((name) => ({ name, what: firstSentence(readJson<{ why?: string }>(join(dir, `${name}.json`))?.why ?? '') })),
  skills: ({ dir }) => namesIn(dir, '').filter((name) => isDir(join(dir, name)))
    .map((name) => ({ name, what: descriptionOf(readText(join(dir, name, 'SKILL.md')) ?? '') })),
};

/** Every item of a kind across the packs, each with its pack and its one line (the catalogue pages and the list of what is new read this one walk). */
export function itemsOf(root: string, kind: Kind, describe: (hook: string) => string): NewItem[] {
  return packNames(root).flatMap((pack) => ITEMS[kind]({ root, pack, dir: join(root, 'packs', pack, kind), describe }).map((i) => ({ pack, ...i })));
}

/** Where an item's own page lives, by its path from the repo's root (scripts/item-pages.mts writes it). */
export const itemPage = (kind: Kind, i: Pick<NewItem, 'pack' | 'name'>): string => `docs/catalog/${kind}/${i.pack}/${i.name}.md`;

/** The items as a list under each pack's name; with `href`, each name links to the page it returns. */
export const byPack = (items: readonly NewItem[], href?: (i: NewItem) => string): string[] => [...new Set(items.map((i) => i.pack))]
  .flatMap((pack) => ['', `**${pack}**`, '', ...items.filter((i) => i.pack === pack)
    .map((i) => `- ${href ? `[\`${i.name}\`](${href(i)})` : `\`${i.name}\``}: ${i.what}`)]);

/** A hook's one line: the base hooks' hand-written table, else the line the shipped file keeps for a hook outside base. */
export function hookLine(root: string, described: ReadonlyMap<string, string>): (hook: string) => string {
  const shipped = readJson<Shipped>(join(root, SHIPPED_FILE));
  return (hook) => shipped?.describe[hook] ?? described.get(hook) ?? '';
}

/** The block between the README's markers, and the items with no line of their own to show. */
export function newSince(root: string, described: ReadonlyMap<string, string>): { block: string; missing: string[] } {
  const shipped = readJson<Shipped>(join(root, SHIPPED_FILE));
  if (shipped === null) return { block: '', missing: [SHIPPED_FILE] };
  const describe = hookLine(root, described);
  const packs = packNames(root);
  const kinds = KIND_NAMES.map((kind) => ({ kind, items: itemsOf(root, kind, describe).filter((i) => !shipped[kind].includes(i.name)) }));
  const fresh = packs.filter((p) => !shipped.packs.includes(p)).map((p) => `\`${p}\``);
  const counts = kinds.map(({ kind, items }) => `${items.length} ${KINDS[kind]}`).join(', ');
  const head = `New since ${shipped.version}: ${counts}, and ${fresh.length} pack${fresh.length === 1 ? '' : 's'} (${fresh.join(', ')}).`;
  const lists = kinds.map(({ kind, items }) => ['<details>', `<summary><b>${items.length} new ${KINDS[kind]}</b></summary>`, ...byPack(items), '', '</details>'].join('\n'));
  const missing = kinds.flatMap(({ items }) => items).filter((i) => i.what === '').map((i) => `${i.pack}/${i.name}`);
  return { block: [head, ...lists].join('\n\n'), missing };
}
