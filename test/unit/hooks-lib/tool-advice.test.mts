// tool-advice.mts (KWB-390, keyed by KWB-402): the wrapper a refusal names is one the project has, in order buildq.mjs,
// governed.mjs, the layout's own build and test commands, else plain words. Each case is a fresh project folder.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { toJson } from '../../../packs/base/hooks/lib/json.mts';
import { runsTests, wrapperAdvice } from '../../../packs/base/hooks/lib/tool-advice.mts';

const project = (files: Record<string, string>): string => {
  const dir = scratchDir('tool-advice-');
  for (const [path, text] of Object.entries(files)) put(join(dir, path), text);
  return dir;
};

test('runsTests reads the first two words: ctest, go test and cargo bench run tests; a build does not', () => {
  assert.equal(runsTests('ctest --preset dev'), true);
  assert.equal(runsTests('go test ./...'), true);
  assert.equal(runsTests('cargo bench'), true);
  assert.equal(runsTests('cmake --build --preset dev'), false);
  assert.equal(runsTests('make -C build latest'), false, 'a word past the second is not read');
});

test('a project with buildq.mjs is told buildq, even when it has governed.mjs too', () => {
  const dir = project({ '.claude/tools/buildq.mjs': '', '.claude/tools/governed.mjs': '' });
  assert.equal(wrapperAdvice(dir, 'ctest --preset dev'), 'node .claude/tools/buildq.mjs ctest --preset dev');
});

test('a project with governed.mjs alone is told governed, for test or for build by the command', () => {
  const dir = project({ '.claude/tools/governed.mjs': '' });
  assert.equal(wrapperAdvice(dir, 'go test ./...'), 'node .claude/tools/governed.mjs --for test -- go test ./...');
  assert.equal(wrapperAdvice(dir, 'go build ./...'), 'node .claude/tools/governed.mjs --for build -- go build ./...');
});

test('a project with no wrapper is told its own layout commands by name, else plain words, never a path it lacks', () => {
  const named = project({ '.claude/layout.json': toJson({ commands: { build: 'make', test: 'make check' } }) });
  assert.equal(wrapperAdvice(named, 'make'), "the project's own command (.claude/layout.json commands, build: `make`; test: `make check`)");
  const bare = project({ '.claude/layout.json': toJson({}) });
  assert.equal(wrapperAdvice(bare, 'make'), "the project's own build and test commands");
  assert.doesNotMatch(wrapperAdvice(bare, 'make'), /\.claude\/tools\//, 'no tool path the project does not have');
});
