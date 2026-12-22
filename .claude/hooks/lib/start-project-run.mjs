// Is a Bash call exactly one run of the start-project tool (KWB-456)? stay-inside lets that one call begin a new project, because
// the tool makes a folder that is no project yet, and refuses every other write there. The whole command must be the run: one
// simple command, `node <project>/.claude/tools/start-project.mjs <args>`, with nothing chained, no redirect, no heredoc, no
// `$( )` or backtick, and a --root that is the folder holding the project (or none).
import { dirname, resolve } from 'node:path';
import { cutHeredocs, lex } from './shell-lex.mjs';
export const TOOL_REL = '.claude/tools/start-project.mjs';
/** True when `command`, run in `cwd`, is only the start-project tool of the project at `root` (or of its checkout `checkout`). */
export function isStartProjectRun(command, cwd, roots, home) {
    const heredocs = cutHeredocs(command);
    if (heredocs.text !== command)
        return false;
    const tokens = lex(command);
    if (!tokens.length || tokens.some((t) => !('w' in t) || (t.subs?.length ?? 0) > 0))
        return false;
    const words = tokens.map((t) => ('w' in t ? t.w : ''));
    const [node, tool, ...args] = words;
    if (node !== 'node' || !tool)
        return false;
    const path = resolve(cwd, tool.replace(/^~(?=\/|$)/, home ?? '~'));
    const owner = roots.find((r) => path === resolve(r, TOOL_REL));
    if (!owner)
        return false;
    const at = args.indexOf('--root');
    if (at < 0)
        return true;
    const root = args[at + 1];
    return root !== undefined && resolve(cwd, root.replace(/^~(?=\/|$)/, home ?? '~')) === dirname(owner);
}
