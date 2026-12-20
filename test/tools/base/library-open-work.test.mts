// library-open-work (KWB-477): chip-search also reads the library's worktrees and unmerged branches, and says a hit there is not on main.
// The JUPITER-80 case, planted: its service manual and chips sat on unmerged branches in the library's own worktrees.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { openWork, said, termsOf } from '../../../packs/base/tools/library-open-work.mts';

const TOOL = fileURLToPath(new URL('../../../packs/base/tools/chip-search.mts', import.meta.url));
const ENV = { PATH: process.env['PATH'], GIT_AUTHOR_NAME: 'k', GIT_AUTHOR_EMAIL: 'k@e.invalid', GIT_COMMITTER_NAME: 'k', GIT_COMMITTER_EMAIL: 'k@e.invalid' };
const git = (cwd: string, ...args: string[]): void => { const r = spawnSync('git', args, { cwd, env: ENV, encoding: 'utf8' }); assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`); };
const put = (file: string, text = 'x\n'): void => { mkdirSync(join(file, '..'), { recursive: true }); writeFileSync(file, text); };

/** A library: main holds the search tool and one manual; a branch in its own worktree holds the JUPITER-80 manual and chips committed,
 *  a second worktree holds one more uncommitted, and a merged branch holds nothing main lacks. */
function library(): string {
  const dir = mkdtempSync(join(tmpdir(), 'reference-library-'));
  put(join(dir, 'tools/search.mjs'), "console.log('from: files ' + process.argv.slice(2).join(' '));\n");
  put(join(dir, 'manuals/roland/jx-8p.md'));
  git(dir, 'init', '-q', '-b', 'main'); git(dir, 'add', '.'); git(dir, 'commit', '-q', '-m', 'main');
  git(dir, 'branch', 'work/merged');
  git(dir, 'worktree', 'add', '-q', '-b', 'work/jupiter80-sources', join(dir, '.claude/worktrees/j80-sources'));
  const wt = join(dir, '.claude/worktrees/j80-sources');
  put(join(wt, 'manuals/roland/jupiter-80-service-manual.md')); put(join(wt, 'manuals/roland/jupiter-80-midi-implementation.md'));
  git(wt, 'add', '.'); git(wt, 'commit', '-q', '-m', 'sources');
  git(dir, 'worktree', 'add', '-q', '-b', 'work/jupiter80-chips', join(dir, '.claude/worktrees/j80-chips'));
  put(join(dir, '.claude/worktrees/j80-chips/chips/jupiter80/pcm-chip.md'));   // never committed
  return dir;
}

test('a question is cut into its words, flags and short words left out, punctuation ignored', () => {
  assert.deepEqual(termsOf(['--model', 'JUPITER-80', 'service manual', 'of']), ['jupiter80', 'service', 'manual']);
});

test('the manual on an unmerged branch and the chips in an uncommitted worktree are found, each with where, and main\'s are not', () => {
  const hits = openWork(library(), ['jupiter80'], ENV) ?? [];
  assert.deepEqual(hits.map((h) => [h.path.split('/').pop(), h.branch, h.committed]).sort(), [
    ['jupiter-80-midi-implementation.md', 'work/jupiter80-sources', true],
    ['jupiter-80-service-manual.md', 'work/jupiter80-sources', true],
    ['pcm-chip.md', 'work/jupiter80-chips', false],
  ]);
  assert.match(said(hits), /NOT ON MAIN: manuals\/roland\/jupiter-80-service-manual\.md  \[committed on work\/jupiter80-sources, worktree .*j80-sources\]/);
  assert.match(said(hits), /landed on main .* before it is used; it is never converted or written again/);
  assert.deepEqual(openWork(library(), ['jx8p'], ENV), [], 'a manual that is on main is no open work');
  assert.equal(openWork(mkdtempSync(join(tmpdir(), 'no-git-')), ['jupiter80'], ENV), null, 'a library that is no repo is not read');
});

test('chip-search prints the library\'s own answer, then the open work, and the exit code is the search\'s', () => {
  const dir = library();
  const r = spawnSync(process.execPath, [TOOL, '--model', 'JUPITER-80'], { encoding: 'utf8', env: { ...process.env, REFERENCE_LIBRARY: dir } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^from: files --model JUPITER-80$/m);
  assert.match(r.stdout, /NOT ON MAIN: .*jupiter-80-service-manual\.md/);
});

test('every skill that looks in the library first says to check its open branches and worktrees, and each stays under 8,000 characters', () => {
  for (const rel of ['base/skills/chip-search', 'base/skills/pdf-to-md', 'reverse-engineering/skills/re-toolchain', 'reverse-engineering/skills/file-a-service-manual', 'reverse-engineering/skills/gather-sources', 'reverse-engineering/skills/file-a-factory-bank']) {
    const text = readFileSync(fileURLToPath(new URL(`../../../packs/${rel}/SKILL.md`, import.meta.url)), 'utf8');
    assert.match(text, /open branches and worktrees too/, rel);
    assert.match(text, /landed on main before it is used or duplicated, never converted or written again/, rel);
    assert.ok(text.length < 8000, rel);
  }
});
