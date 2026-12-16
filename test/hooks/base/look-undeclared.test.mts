// Panel code in C++ with no look declared: the landing says so and goes through; a covered file, a test and a web page with no looks are quiet.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { undeclaredDrawing } from '../../../packs/base/hooks/lib/look-undeclared.mts';
import { matchesAny } from '../../../packs/base/hooks/lib/glob.mts';
import { readJson } from '../../../packs/base/hooks/lib/json.mts';
import { bashOf, commitFiles, git, runHook, scratchProject } from '../../../packs/base/hooks/lib/selftest.mts';
import type { Layout } from '../../../packs/base/hooks/lib/types.d.mts';

const KIT = fileURLToPath(new URL('../../..', import.meta.url));
const DRAWN = readJson<{ concepts: Record<string, string[]> }>(`${KIT}/packs/base/pack.json`)?.concepts['drawn-ui'] ?? [];
const layout = (more: Partial<Layout> = {}): Layout => ({ folders: {}, concepts: { 'drawn-ui': DRAWN }, kinds: {}, ...more });

test('the concept reaches panel code wherever a plugin keeps it, and no engine or tool code', () => {
  const drawn = ['src/app/panel/Dial.cpp', 'src/app/screen/Pages.h', 'src/app/editor/Tabs.cpp', 'src/ui/settings/Row.cpp',
    'Source/units/one/ui/Front.cpp', 'lib/painter/src/card/Card.cpp', 'lib/app/src/PluginEditor.h', 'Source/MainPanel.mm', 'web/page.tsx', 'site.css'];
  for (const f of drawn) assert.ok(matchesAny(f, DRAWN), f);
  for (const f of ['src/dsp/Filter.cpp', 'src/main.rs', 'tools/build.py', 'server/routes.ts', 'README.md']) assert.equal(matchesAny(f, DRAWN), false, f);
});

test('native drawing code no look covers is named; covered code, tests and a web page of a project with no looks are not', () => {
  const changed = ['src/ui/Card.cpp', 'src/dsp/Filter.cpp', 'tests/ui/Card.cpp', 'src/ui/Page.tsx'];
  assert.deepEqual(undeclaredDrawing(layout(), changed), ['src/ui/Card.cpp']);
  const looks = [{ name: 'card', reference: 'design/card.webp', code: ['src/ui/*.cpp'] }];
  assert.deepEqual(undeclaredDrawing(layout({ looks }), changed), ['src/ui/Page.tsx'], 'once a look is declared, every drawn file counts');
  assert.deepEqual(undeclaredDrawing(layout({ concepts: { ui: ['lib/app/live.*'] } }), ['lib/app/live.cpp']), ['lib/app/live.cpp'], 'its own ui concept');
});

test('a landing of undeclared panel code is told, not refused', () => {
  const dir = scratchProject({ 'src/ui/Card.cpp': 'v1\n', 'src/dsp/Filter.cpp': 'f1\n' }, { concepts: { 'drawn-ui': DRAWN } });
  git(dir, 'init', '-q', '-b', 'main');
  commitFiles(dir, 'base', {});
  git(dir, 'switch', '-q', '-c', 'work/ui');
  commitFiles(dir, 'a panel change', { 'src/ui/Card.cpp': 'v2\n' });
  git(dir, 'switch', '-q', '-c', 'work/dsp', 'main');
  commitFiles(dir, 'an engine change', { 'src/dsp/Filter.cpp': 'f2\n' });
  git(dir, 'switch', '-q', 'main');
  const land = (branch: string) => runHook(`${KIT}/packs/base/hooks/look-gate.mjs`, dir, { hook_event_name: 'PreToolUse', ...bashOf(`git merge --ff-only ${branch}`, dir) });
  const ui = land('work/ui');
  assert.equal(ui.status, 0, ui.stderr);
  assert.match(ui.stdout, /no look covers: src\/ui\/Card\.cpp/);
  assert.doesNotMatch(land('work/dsp').stdout, /no look covers/);
});
