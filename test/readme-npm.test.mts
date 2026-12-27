// The README as npm shows it (KWB-527): the kit's own README fits the registry and every link in it works there, and each fault the
// check exists for, planted, is seen red. 2.1.4 to 2.1.7 published a README of 115 to 125 KB; the registry kept 65,537 characters of it
// and npmjs.com showed "This package does not have a README". The release's verify step runs this check before every publish.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readText } from '../packs/base/hooks/lib/files.mts';
import { BLOB } from '../scripts/counts-book.mts';
import { checkRoot, NPM_README_LIMIT, readmeProblems, servedProblems } from '../scripts/readme-npm.mts';

const KIT = fileURLToPath(new URL('..', import.meta.url));
const readme = readText(join(KIT, 'README.md')) ?? '';
const tree = (path: string): string | null => readText(join(KIT, path));

test('the kit\'s README fits npm: under the limit, every link a whole URL to a file and an anchor the tree holds', () => {
  assert.ok(readme.length > 0, 'the README is read');
  assert.deepEqual(checkRoot(KIT), []);
});

test('a README past the limit is red, and the old 125 KB one names its size first (KWB-527)', () => {
  const long = `${readme}\n${'x'.repeat(NPM_README_LIMIT)}\n`;
  assert.match(readmeProblems(long, tree)[0] ?? '', /bytes; npm keeps 65,536/);
});

test('a relative link or image, a missing file and a missing anchor are each red', () => {
  const plants: [string, RegExp][] = [
    ['![hero](docs/hero.webp)', /relative path npm cannot resolve/],
    ['<img src="docs/hero.webp">', /relative path npm cannot resolve/],
    [`[gone](${BLOB}docs/no-such-page.md)`, /the tree does not hold/],
    [`[gone](${BLOB}docs/hooks.md#no-such-heading)`, /an anchor docs\/hooks\.md does not hold/],
    ['[here](#no-such-heading)', /an anchor it does not hold/],
  ];
  for (const [line, why] of plants) {
    const found = readmeProblems(`${readme}\n${line}\n`, tree);
    assert.equal(found.length, 1, `${line} gives one problem`);
    assert.match(found[0] ?? '', why, line);
  }
});

test('a link inside a code fence is text, not a link', () => {
  assert.deepEqual(readmeProblems(`${readme}\n\`\`\`\n![hero](docs/hero.webp)\n\`\`\`\n`, tree), []);
});

test('what the registry serves must be the README byte for byte: a cut copy is red', () => {
  assert.deepEqual(servedProblems(readme, readme), []);
  assert.match(servedProblems(readme, readme.slice(0, 1000))[0] ?? '', /npm serves a README of 1000 characters/);
});
