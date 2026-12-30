// KWB-623 (vsynthgt B-3053): closing the plug-in's window in a DAW lost the page the user was on. The gate header is compiled against a
// small plug-in that keeps its view, one that keeps it in the editor, and the plant.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';

const TOOLS = fileURLToPath(new URL('../../../packs/instrument-shell/tools', import.meta.url));
const NO_CXX = spawnSync('c++', ['--version']).status === 0 ? false : 'no C++ compiler here';

const MAIN = `#include "view-state-gate.h"
#include <cstdio>
// kept: the processor's copy, -1 when it holds none; page: the open editor's, gone with it
struct Host {
  bool keeps; int kept = 0, saved = 0, page = 0;
  bool open() { page = keeps && kept >= 0 ? kept : 0; return true; }
  void close() {}
  void move() { page = 2; if (keeps) kept = page; }
  std::vector<std::string> place() { return { "page: " + std::to_string (page) }; }
  void forget() { kept = -1; }
  bool reload() { saved = kept; kept = saved; return open(); }
};
int main (int argc, char** argv) {
  Host host { std::string (argv[1]) == "keeps" };
  const auto report = viewstate::judge (host, argc > 2 ? argv[2] : "");
  std::puts (report.text.c_str());
  return report.ok ? 0 : 1;
}
`;

test('a view kept by the processor is green; one kept by the editor, and the plant, are red', { skip: NO_CXX }, () => {
  const dir = scratchDir('view-state-');
  put(join(dir, 'main.cpp'), MAIN);
  const built = spawnSync('c++', ['-std=c++20', `-I${TOOLS}`, join(dir, 'main.cpp'), '-o', join(dir, 'gate')], { encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr);
  const run = (...args: string[]) => spawnSync(join(dir, 'gate'), args, { encoding: 'utf8' });
  assert.match(run('keeps').stdout, /^GREEN view state/);
  const forgets = run('editor');
  assert.equal(forgets.status, 1);
  assert.match(forgets.stdout, /closed and opened: 'page: 2' was lost/);
  assert.match(run('keeps', 'view-state-not-restored').stdout, /RED view state/);
  assert.match(run('keeps', 'no-such-plant').stdout, /no plant named/);
});
