// library-first (KWB-443, KWB-444): a chip page, a data sheet or a circuit report is never kept as a copy in a project, and a
// chip the reference library holds, by its number or as the same chip under another maker's number, is never filed again. The
// installed hook is run as a program against a base install; a scratch library stands in for the real one, its resolver
// (tools/chip-plan.mjs) answering for a 4580 by any maker.
import { join } from 'node:path';
import { assert, fresh, hookRun, mkdirSync, test, writeFileSync } from '../../kit-cli.mts';
import { git } from '../../fixtures/installs.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

const dir = (): string => fixture('base');
const write = (file_path: string, content = '# page\n'): Record<string, unknown> => ({ hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path, content } });
const stopped = (r: { status: number | null }): boolean => r.status === 2;

const scratchLibrary = (): string => {
  const lib = fresh('library-first-lib-');
  mkdirSync(join(lib, 'chips', 'jrc', 'njm4580'), { recursive: true });
  mkdirSync(join(lib, 'tools'), { recursive: true });
  writeFileSync(join(lib, 'chips', 'jrc', 'njm4580', 'NJM4580.md'), '# NJM4580\n');
  writeFileSync(join(lib, 'tools', 'chip-plan.mjs'), "const n = process.argv[process.argv.indexOf('--part') + 1];\n"
    + "console.log(JSON.stringify([/4580/.test(n) ? { status: 'variant', part: 'NJM4580', path: 'chips/jrc/njm4580' } : { status: 'new' }]));\n");
  git(lib, 'init', '-q');
  return lib;
};

// the path inside the project the contract runs the hook in (dir() makes a new project on each call)
holdsTheContract({ hook: 'library-first.mjs', dir, same: (project: string) => ({ payload: write(join(project, 'docs/circuits/chips/AK4393.md')), status: 2 }) });

test('library-first: a chip page or a circuit report in a project stops it; the change order and code stay', () => {
  const project = dir();
  assert.equal(stopped(hookRun(project, 'library-first.mjs', write(join(project, 'docs/circuits/chips/AK4393.md')))), true);
  assert.equal(stopped(hookRun(project, 'library-first.mjs', write(join(project, 'docs/circuits/main-1.md')))), true);
  assert.equal(stopped(hookRun(project, 'library-first.mjs', write(join(project, 'docs/circuits/change-order.md')))), false);
  assert.equal(stopped(hookRun(project, 'library-first.mjs', write(join(project, 'src/chips/sid.cpp')))), false);
});

test('library-first: removing a copy from a project passes', () => {
  const project = dir();
  const rm = { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'rm -f docs/circuits/chips/AK4393.md' } };
  assert.equal(stopped(hookRun(project, 'library-first.mjs', rm)), false);
});

test('library-first: a chip the library holds under another maker\'s number is not filed again, unless its page says why', () => {
  const lib = scratchLibrary();
  const again = join(lib, 'chips', 'jrc', 'jrc4580', 'JRC4580.md');
  const r = hookRun(dir(), 'library-first.mjs', write(again));
  assert.equal(stopped(r), true);
  assert.match(r.stderr, /holds it as NJM4580 \(chips\/jrc\/njm4580\/\)[\s\S]*chip-plan\.mjs/);
  assert.equal(stopped(hookRun(dir(), 'library-first.mjs', write(again, '# JRC4580\n\nDistinct from: NJM4580 (another die)\n'))), false);
  assert.equal(stopped(hookRun(dir(), 'library-first.mjs', write(join(lib, 'chips', 'hitachi', 'hd6417750', 'HD6417750.md')))), false, 'a new part passes');
});

test('library-first is on in a base install with nothing enabled', () => {
  const project = dir();
  assert.equal(stopped(hookRun(project, 'library-first.mjs', write(join(project, 'docs/datasheets/NE5532.md')))), true);
});

test('library-first: a factory bank written into the library stops it; its record passes (KWB-445)', () => {
  const lib = scratchLibrary();
  assert.equal(stopped(hookRun(dir(), 'library-first.mjs', write(join(lib, 'banks', 'roland', 'd-50', 'D-50.syx')))), true);
  assert.equal(stopped(hookRun(dir(), 'library-first.mjs', write(join(lib, 'banks', 'roland', 'd-50', 'D-50.md')))), false);
});
