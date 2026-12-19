// bug-selftest: the world the bug-index hooks' selftests and tests plant (KWB-448, KWB-449): a scratch project with a log of its own
// and a sibling project beside it holding vsynthgt's real rows, a scratch kit checkout (a git repo whose second commit is the one that
// closed KWB-447), the project's lock at the older or the newer of the two commits, and a cache folder of its own. The rows are
// copied text (bug-fixtures.mts). Nothing here reads the machine's own logs or cache.
import { join } from 'node:path';
import { KIT_ROWS, VSYNTHGT_ROWS } from './bug-fixtures.mts';
import { gitOut } from './git-run.mts';
import { put } from './files.mts';
import { KIT } from './kit-version.mts';
import { commitFiles, git, scratchProject } from './selftest.mts';

export interface World { dir: string; env: Record<string, string>; old: string; fix: string }

const TABLE = '| # | Found | What happens | Where |\n|---|---|---|---|\n';
const table = (rows: readonly string[]): string => `# workflow bugs\n\n## Open\n\n${TABLE}${rows.join('\n')}\n`;
const hasId = (row: string, id: string): boolean => row.startsWith(`| ${id} |`);

/** The planted world; the lock says the project's kit is at the older commit (`lock: 'old'`) or at the one that closed KWB-447 (`'fix'`). */
export function plantWorld(lock: 'old' | 'fix'): World {
  const kit = scratchProject({ 'package.json': `{"name":"${KIT}","version":"0.0.0"}\n`, 'packs/base/hooks/ends-by-itself.mts': '// hook\n',
    'packs/base/rules/a-command-that-never-ends-has-a-timer.md': '# rule\n' });
  git(kit, 'init', '-q');
  commitFiles(kit, 'rows before KWB-447', { 'workflow-bugs.md': table(KIT_ROWS.filter((r) => !hasId(r, 'KWB-447'))) });
  const old = gitOut(['rev-parse', 'HEAD'], { cwd: kit, env: process.env }) ?? '';
  commitFiles(kit, 'KWB-447 closed', { 'workflow-bugs.md': table(KIT_ROWS) });
  const fix = gitOut(['rev-parse', 'HEAD'], { cwd: kit, env: process.env }) ?? '';
  const cache = scratchProject();
  const dir = scratchProject({ 'others/vsynthgt/workflow-bugs.md': table(VSYNTHGT_ROWS), 'workflow-bugs.md': table([]), 'README.md': '# project\n' },
    { bugIndex: { roots: ['others'] } } as never);
  put(join(dir, '.claude', 'claude-packs.lock.json'), JSON.stringify({ kit: '0.0.0', packs: ['base'], files: {}, kitCommit: lock === 'old' ? old : fix }));
  return { dir, old, fix, env: { CLAUDE_PACKS_KIT: kit, CLAUDE_PACKS_CACHE: join(cache, 'c') } };
}

/** The planted entries a hook is shown: a repeat of KWB-447 (a `watch` held a background job), and one that repeats nothing. */
export const REPEAT_ROW = '| KF-9001 | 2026-12-20 EST, a project (the lead) | An agent started `watch -n 5 ls build` as a background job and waited for its completion notice; watch repeats its command forever, so the job never ended and the session waited an hour until the lead stopped it. | the agent\'s background job |';
export const OTHER_ROW = '| KF-9002 | 2026-12-20 EST, a project (the lead) | The reverb\'s wet level clicks on every preset change because its gain is set without a ramp, and the click is audible in the bounce. | the reverb\'s gain |';
export const REPEAT_TASK = 'unpack the XT firmware into the worktree';
export const OTHER_TASK = 'rename the settings page title and its colour';
