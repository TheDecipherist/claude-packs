// Every skill, rule, lesson check and hook has its own page under docs/catalog, its catalogue line links to it, and the generator
// finds a page edited by hand and a page whose item is gone (scripts/item-pages.mts).
import { strict as assert } from 'node:assert';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { itemPage, itemsOf, KINDS, type Kind } from '../scripts/counts-new.mts';
import { itemPagesOfKit } from '../scripts/counts.mts';
import { CATALOG_DIR, itemPagesDrift, MARK } from '../scripts/item-pages.mts';

const KIT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const pages = itemPagesOfKit(KIT);

test('every item has its page on disk, as the packs make it, and no page is left over', () => {
  const kinds = Object.keys(KINDS) as Kind[];
  const items = kinds.flatMap((kind) => itemsOf(KIT, kind, () => '').map((i) => itemPage(kind, i)));
  assert.ok(items.length > 500, `${items.length} items found: the walk lost the packs`);
  assert.deepEqual([...pages.keys()].sort(), [...items].sort());
  assert.deepEqual(itemPagesDrift(KIT, pages), { stale: [], gone: [] }, 'run node scripts/counts.mts');
});

test('each catalogue line links to its item page', () => {
  for (const kind of Object.keys(KINDS) as Kind[]) {
    const catalogue = readText(join(KIT, 'docs', `${kind}.md`)) ?? '';
    for (const item of itemsOf(KIT, kind, () => '')) {
      const link = `(${itemPage(kind, item).replace(/^docs\//, '')})`;
      assert.ok(catalogue.includes(link), `docs/${kind}.md has no link to ${link}`);
    }
  }
});

test('a page edited by hand is stale, and a marked page no item makes is gone; an unmarked file is never touched', () => {
  const edited = [...pages.keys()][0] ?? '';
  const changed = new Map(pages);
  changed.set(edited, `${pages.get(edited) ?? ''}\nan edit by hand\n`);
  assert.deepEqual(itemPagesDrift(KIT, changed).stale, [edited]);
  const dir = join(KIT, CATALOG_DIR, 'rules', 'no-such-pack');
  mkdirSync(dir, { recursive: true });
  try {
    writeFileSync(join(dir, 'gone.md'), `${MARK}\n# gone\n`);
    writeFileSync(join(dir, 'mine.md'), '# a page someone wrote\n');
    assert.deepEqual(itemPagesDrift(KIT, pages).gone, [join(CATALOG_DIR, 'rules', 'no-such-pack', 'gone.md')]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
