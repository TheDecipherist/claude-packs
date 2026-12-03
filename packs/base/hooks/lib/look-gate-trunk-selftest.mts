// look-gate's trunk rows (KWB-389): a branch stacked on a working trunk that is ahead of origin/main. Read against origin/main it
// is told every look is due, and a landing on the working trunk is never judged. With layout.json `"trunk"` the branch is judged
// against the trunk, and a real look change on it is still refused at the landing.
import { join } from 'node:path';
import { parseJson, toJson } from './json.mts';
import { commitFiles, git, put, runHook, scratchProject } from './selftest.mts';
import type { VerdictRow } from './types.d.mts';
import { readText } from './files.mts';

const LOOKS = { looks: [{ name: 'home', reference: 'design/reference/home.webp', code: ['src/ui/**'] }] };

export function trunkRows(hook: string): VerdictRow[] {
  const dir = scratchProject({ 'src/ui/Card.cpp': 'v1\n', 'src/core/Engine.cpp': 'e1\n', 'design/reference/home.webp': 'x' }, LOOKS);
  git(dir, 'init', '-q', '-b', 'main');
  commitFiles(dir, 'base', {});
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'main');
  // the working trunk: a look change already landed on it (with its report elsewhere), and the layout that names it
  git(dir, 'switch', '-q', '-c', 'work/trunk');
  put(join(dir, '.claude/layout.json'), toJson({ ...LOOKS, trunk: 'work/trunk' }));
  commitFiles(dir, 'the working trunk is ahead of origin/main', { 'src/ui/Card.cpp': 'v2\n' });
  git(dir, 'update-ref', 'refs/remotes/origin/work/trunk', 'work/trunk');
  // a branch stacked on it, in a worktree, as an agent works; the layout without the key is the old project's
  git(dir, 'switch', '-q', '-c', 'work/stack');
  put(join(dir, '.claude/layout.json'), toJson(LOOKS));
  commitFiles(dir, 'stacked: engine only, layout with no trunk key', { 'src/core/Engine.cpp': 'e2\n' });
  git(dir, 'switch', '-q', '-c', 'work/stack-ui', 'work/trunk');
  commitFiles(dir, 'stacked: a real look change', { 'src/ui/Card.cpp': 'v3\n' });
  git(dir, 'switch', '-q', 'main');
  const wt = join(dir, '.claude/worktrees/stack');
  git(dir, 'worktree', 'add', '-q', wt, 'work/stack');
  const build = (cwd: string): string => runHook(hook, dir, { hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_input: { command: 'npm run build' }, cwd }).stdout;
  const noKey = build(wt);                                  // the main checkout is on main: the fallback trunk is main, the old reading
  const layout = parseJson<Record<string, unknown>>(readText(join(wt, '.claude/layout.json')) ?? '{}', {}) ?? {};
  commitFiles(wt, 'name the trunk', { '.claude/layout.json': toJson({ ...layout, trunk: 'work/trunk' }) });
  const keyed = build(wt);
  git(dir, 'worktree', 'add', '-q', join(dir, '.claude/worktrees/ui'), 'work/stack-ui');
  const real = build(join(dir, '.claude/worktrees/ui'));
  // the landing on the working trunk itself: the main checkout holds it
  git(dir, 'switch', '-q', 'work/trunk');
  const land = (branch: string): number | null => runHook(hook, dir, { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: `git merge --ff-only ${branch}` }, cwd: dir }).status;
  return [
    ['KWB-389: with no trunk key and the main checkout on main, a stacked branch is judged against main (the fallback)', /draws home/.test(noKey) ? 1 : 0, 1],
    ['KWB-389: with layout "trunk", a branch stacked on a trunk ahead of origin/main is told no false look is due', keyed === '' ? 1 : 0, 1],
    ['KWB-389: a real look change on the stacked branch is still named after a build', /draws home/.test(real) ? 1 : 0, 1],
    ['KWB-389: a landing on the named trunk is judged: a look change with no report is refused', land('work/stack-ui'), 2],
    ['KWB-389: a landing on the named trunk of a branch that changed no look code passes', land('work/stack'), 0],
  ];
}
