// trunk: the project's trunk, read in ONE place (KWB-389). Every gate that diffs a branch against its trunk or decides whether a
// merge is a landing asks here; none keeps its own list of 'main' and 'master'. The trunk is, in order:
//   1. layout.json `"trunk"`: the branch the project names (bandwarp: "work/bandwarp", a working trunk ahead of origin/main);
//   2. the branch the repo's main checkout is on (the first entry of `git worktree list`), read from a linked worktree, when it holds one;
//   3. main, then master (origin/main as before).
// `trunkRef` is the ref to diff against: origin/<trunk> when it exists, else the local branch, else undefined.
// `isTrunkBranch` is what a landing is judged on: the trunk, and main and master as the gates always read them.
//   trunkOf(root, env)         -> { name, source }
//   trunkRef(root, env)        -> string | undefined
//   isTrunkBranch(root, env, branch) -> boolean
//   refIsTrunk(root, env, ref) -> boolean   a merge of the trunk itself (`origin/<trunk>`, `<trunk>`) is no landing
import { realpathSync } from 'node:fs';
import { gitOut } from './git-run.mjs';
import { refExistsIn } from './git-state.mjs';
import { readLayout } from './layout.mjs';
/** The names the gates have always read as trunks, kept beside the project's own. */
export const DEFAULT_TRUNKS = ['main', 'master'];
/** The branch the repo's main checkout holds, read from a linked worktree; null when `root` is the main checkout itself (the
 *  branch it works on is the work, not the trunk: a project with one checkout switches branches in it), detached, bare, no repo. */
function mainCheckoutBranch(root, env) {
    const first = (gitOut(['worktree', 'list', '--porcelain'], { cwd: root, env }) ?? '').split('\n\n')[0] ?? '';
    const path = first.match(/^worktree (.+)$/m)?.[1];
    if (!path || /^bare$/m.test(first) || realpathSync(path) === realpathSync(root))
        return null;
    return first.match(/^branch refs\/heads\/(.+)$/m)?.[1] ?? null;
}
export function trunkOf(root, env) {
    const named = readLayout(root).trunk;
    if (typeof named === 'string' && named)
        return { name: named, source: 'layout' };
    const held = mainCheckoutBranch(root, env);
    if (held)
        return { name: held, source: 'main-checkout' };
    return { name: DEFAULT_TRUNKS.find((t) => refExistsIn(root, env, `origin/${t}`) || refExistsIn(root, env, t)) ?? 'main', source: 'default' };
}
export function trunkRef(root, env) {
    const { name } = trunkOf(root, env);
    const found = [`origin/${name}`, name].find((r) => refExistsIn(root, env, r));
    if (found)
        return found;
    // the named trunk is not a ref here: the old reading, origin/main or master
    return [...DEFAULT_TRUNKS.map((t) => `origin/${t}`), ...DEFAULT_TRUNKS].find((r) => refExistsIn(root, env, r));
}
/** The trunk's name and main, master: the branches a merge lands on. */
export const trunkNames = (root, env) => [...new Set([trunkOf(root, env).name, ...DEFAULT_TRUNKS])];
export const isTrunkBranch = (root, env, branch) => branch !== '' && trunkNames(root, env).includes(branch);
export const refIsTrunk = (root, env, ref) => trunkNames(root, env).some((t) => ref === t || ref.endsWith(`/${t}`));
