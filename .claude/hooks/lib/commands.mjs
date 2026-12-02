// What a simple command runs: its program and arguments past what command-prefix's bareWords leaves out (assignments, the
// shell's keywords, the launchers), a shell given a script, and the kit's own node tools that run a command they are given
// (buildq.mjs, quiet-test.mjs, governed.mjs), with the tools it went through. The judges of what a command runs (build-guard,
// compile-cache) read this, over shell-lex's `commandsIn`, so a word inside an argument, a path, a quoted string or an echo is
// never a program (KWB-322). (program-writes.mts's programOf is another job: an inline program's code.)
//   whatRuns(words) -> { program: [exe, ...args], through: [shell and tool basenames] }
import { bareWords } from './command-prefix.mjs';
const SHELLS = new Set(['bash', 'sh', 'zsh', 'node']);
/** The kit's tools that run the command they are given (`node .claude/tools/<tool> [flags] [--] <command>`). */
export const COMMAND_TOOLS = new Set(['buildq', 'buildq.mjs', 'quiet-test.mjs', 'governed.mjs']);
export const basenameOf = (path) => path.split('/').pop() ?? '';
/** The program a simple command runs and what it went through. A shell given a script (`bash tools/build.sh build`) runs the
 *  script, so the script is the program; a kit tool's own flags (`--for install --want 1 --`) are its, not the command's. */
export function whatRuns(words) {
    let w = bareWords(words);
    const through = [];
    for (;;) {
        const exe = basenameOf(w[0] ?? '');
        if (SHELLS.has(exe) && w.length > 1 && !(w[1] ?? '').startsWith('-')) {
            through.push(exe);
            w = bareWords(w.slice(1));
            continue;
        }
        if (!COMMAND_TOOLS.has(exe))
            return { program: w, through };
        through.push(exe);
        w = w.slice(1);
        const dash = w.indexOf('--');
        if (dash >= 0)
            w = w.slice(dash + 1);
        else
            while ((w[0] ?? '').startsWith('-'))
                w = w.slice(1);
        w = bareWords(w);
    }
}
