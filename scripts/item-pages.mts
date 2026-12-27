// One page for every skill, rule, lesson check and hook the packs hold, under docs/catalog/<kind>/<pack>/<name>.md, so a reader can open
// any one of them from its catalogue page (docs/skills.md, rules.md, checks.md, hooks.md) and read it whole on GitHub. A page is the
// item's own text, moved and not rewritten: a rule's and a skill's markdown, a check's reason, pattern and examples, a hook's header
// comment and the events it runs on. `node scripts/counts.mts` writes them with the other generated files, removes a page whose item is
// gone (only a page that carries the generator's mark), and `--check` fails while one differs.
import { readdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { isDir, readText } from '../packs/base/hooks/lib/files.mts';
import { readJson } from '../packs/base/hooks/lib/json.mts';
import { hooksOf } from './counts-facts.mts';
import { itemPage, itemsOf, KINDS, type Kind, type NewItem } from './counts-new.mts';

/** The folder the pages live in; every page in it carries MARK, and nothing else is written there. */
export const CATALOG_DIR = 'docs/catalog';
export const MARK = '<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->';
const SINGULAR: Readonly<Record<Kind, string>> = { hooks: 'hook', rules: 'rule', checks: 'lesson check', skills: 'skill' };
const SOURCE: Readonly<Record<Kind, (i: NewItem) => string>> = {
  hooks: (i) => `packs/${i.pack}/hooks/${i.name}.mts`,
  rules: (i) => `packs/${i.pack}/rules/${i.name}.md`,
  checks: (i) => `packs/${i.pack}/checks/${i.name}.json`,
  skills: (i) => `packs/${i.pack}/skills/${i.name}/SKILL.md`,
};

interface Check { why?: string; rule?: string; globs?: string[]; exclude?: string[]; pattern?: string; flags?: string; mode?: string; bad?: string; good?: string }

const withoutFrontmatter = (md: string): string => md.replace(/^---\n.*?\n---\n/s, '');
/** A rule's or skill's text for GitHub: the <constraints> wrapper lines dropped, since an HTML line stops the markdown under it rendering. */
const forGithub = (md: string): string => md.replace(/^<\/?constraints>[ \t]*\n/gm, '');
const withoutTitle = (md: string): string => md.replace(/^\s*# [^\n]*\n/, '');
const fence = (text: string, lang = ''): string => ['```' + lang, text.replace(/\n+$/, ''), '```'].join('\n');
/** A link from a page to a file of the repo, by its path from the repo's root. */
const fromPage = (page: string, target: string): string => relative(join(page, '..'), target);

/** The header every page opens with: what the item is, the pack that holds it, its catalogue and its own file. */
function head(kind: Kind, i: NewItem, title: string): string[] {
  const page = itemPage(kind, i);
  const catalog = `docs/${kind}.md`;
  return [MARK, `# ${title}`, '',
    `\`${i.name}\`, a ${SINGULAR[kind]} of the \`${i.pack}\` pack. [Every ${SINGULAR[kind] === 'lesson check' ? 'check' : SINGULAR[kind]}](${fromPage(page, catalog)}) | [Its file](${fromPage(page, SOURCE[kind](i))})`, ''];
}

/** A hook's header comment, its leading run of `//` lines, as paragraphs. */
function headerComment(source: string): string {
  const lines: string[] = [];
  for (const line of source.split('\n')) {
    if (!line.startsWith('//')) break;
    lines.push(line.replace(/^\/\/ ?/, ''));
  }
  return lines.join('\n').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).join('\n\n');
}

/** The rule a check names, as a link to that rule's page when a pack holds it. */
function ruleLink(root: string, page: string, rule: string | undefined): string | null {
  const name = /([\w-]+)\.md$/.exec(rule ?? '')?.[1];
  if (name === undefined) return null;
  const holder = itemsOf(root, 'rules', () => '').find((r) => r.name === name);
  return holder === undefined ? `\`${name}\`` : `[${name}](${fromPage(page, itemPage('rules', holder))})`;
}

const BODY: Readonly<Record<Kind, (root: string, i: NewItem) => string[]>> = {
  rules: (root, i) => {
    const md = withoutFrontmatter(readText(join(root, SOURCE.rules(i))) ?? '');
    return [...head('rules', i, i.what || i.name), forGithub(withoutTitle(md)).trim()];
  },
  skills: (root, i) => {
    const raw = readText(join(root, SOURCE.skills(i))) ?? '';
    const description = (/^description:\s*(.+)$/m.exec(raw)?.[1] ?? '').replace(/^["']|["']$/g, '').trim();
    const dir = join(root, 'packs', i.pack, 'skills', i.name);
    const beside = readdirSync(dir).filter((f) => f !== 'SKILL.md' && !f.startsWith('.')).sort();
    const page = itemPage('skills', i);
    const files = beside.length === 0 ? [] : ['', '## Files beside it', '',
      ...beside.map((f) => `- [${f}](${fromPage(page, `packs/${i.pack}/skills/${i.name}/${f}`)})${isDir(join(dir, f)) ? ' (a folder)' : ''}`)];
    return [...head('skills', i, i.name), ...(description ? [`> ${description}`, ''] : []), forGithub(withoutTitle(withoutFrontmatter(raw))).trim(), ...files];
  },
  checks: (root, i) => {
    const c = readJson<Check>(join(root, SOURCE.checks(i))) ?? {};
    const page = itemPage('checks', i);
    const rule = ruleLink(root, page, c.rule);
    const reads = [c.globs?.length ? `It reads ${c.globs.map((g) => `\`${g}\``).join(', ')}` : '', c.exclude?.length ? `, leaving out ${c.exclude.map((g) => `\`${g}\``).join(', ')}` : ''].join('');
    return [...head('checks', i, i.name), c.why ?? '', '',
      ...(rule ? [`The rule it holds: ${rule}.`, ''] : []),
      ...(reads ? [`${reads}.`, ''] : []),
      ...(c.pattern ? ['## The pattern', '', `Flags \`${c.flags ?? ''}\`${c.mode ? `, mode \`${c.mode}\`` : ''}.`, '', fence(c.pattern), ''] : []),
      ...(c.bad ? ['## Refused', '', fence(c.bad), ''] : []),
      ...(c.good ? ['## Passes', '', fence(c.good), ''] : [])];
  },
  hooks: (root, i) => {
    const comment = headerComment(readText(join(root, SOURCE.hooks(i))) ?? '');
    const runs = hooksOf(root, i.pack).find((h) => h.name === i.name)?.runs ?? [];
    return [...head('hooks', i, i.name), ...(i.what ? [i.what, ''] : []), comment, '',
      ...(runs.length ? ['## When it runs', '', ...runs.map((r) => `- ${r.event}${r.matcher ? `, on \`${r.matcher}\`` : ''}`)] : [])];
  },
};

/** Every item page the packs make, by its path from the repo's root. */
export function itemPagesOf(root: string, describe: (hook: string) => string): Map<string, string> {
  const pages = new Map<string, string>();
  for (const kind of Object.keys(KINDS) as Kind[]) {
    for (const item of itemsOf(root, kind, describe)) {
      pages.set(itemPage(kind, item), `${BODY[kind](root, item).join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`);
    }
  }
  return pages;
}

/** The pages the generator wrote before, found by their mark under the catalogue folder. */
export function markedPages(root: string): string[] {
  const walk = (dir: string): string[] => (isDir(dir) ? readdirSync(dir).flatMap((f) => {
    const at = join(dir, f);
    return isDir(at) ? walk(at) : f.endsWith('.md') && (readText(at) ?? '').startsWith(MARK) ? [relative(root, at)] : [];
  }) : []);
  return walk(join(root, CATALOG_DIR)).sort();
}

/** The item pages that differ from what the packs make, and the marked pages no item makes any more. */
export function itemPagesDrift(root: string, pages: ReadonlyMap<string, string>): { stale: string[]; gone: string[] } {
  return {
    stale: [...pages.keys()].filter((p) => readText(join(root, p)) !== pages.get(p)).sort(),
    gone: markedPages(root).filter((p) => !pages.has(p)),
  };
}

/** Removes the marked pages no item makes any more. */
export function removeGone(root: string, gone: readonly string[]): void {
  for (const page of gone) rmSync(join(root, page));
}
