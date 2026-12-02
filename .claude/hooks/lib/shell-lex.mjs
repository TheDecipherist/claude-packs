// shell-lex: a shell command's text as words and operators, for shell-writes. Split out of shell-writes.mjs when it
// passed the 300-line limit (KWB-118); its one job is reading the text, never judging what the command does.
//
//   cutHeredocs(command) -> { text, bodies }   each heredoc's body cut out, in order, its marker left as <<HEREDOCn
//   lex(text) -> [{ w } | { op, fd?, doc? }]  words with their quotes removed, and the operators: redirections,
//       ;, &&, ||, |, &, and the child-shell marks ( ) $( and the backtick, which shellWrites keeps a folder for
//   dropHeredocs(command) -> text              heredoc bodies removed (W2.5: the one owner; the guards used 8 copies)
//   blankQuotes(text) -> text                  every quoted string made '' (the guards used 4 copies)
//   splitCommand(text, opts) -> [segment]      the pieces between &&, ||, ;, | (and newline, &, subshell marks on request)
//   installedPackages(command) -> [{ part, packages }]   each npm/pnpm/yarn/bun install|add and what it names
//   simpleCommands(command) -> [[word]]       each simple command's words, in the order they run (the one parse a judge reads)
//   commandsIn(command, cwd, home) -> [{ words, cwd }]   the same, each with the folder every cd before it leaves
// Text inside quotes, and a heredoc's body, is never read as a command.
import { resolve } from 'node:path';
// Heredoc bodies are cut out of the command and kept, in order, for the command that reads them.
export function cutHeredocs(command) {
    const lines = command.split('\n');
    const out = [];
    const bodies = [];
    const MARK = /(?<!<)<<(?!<)(-?)\s*(['"]?)([A-Za-z_][\w-]*)\2/g;
    for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i] ?? '';
        const marks = [...line.matchAll(MARK)];
        let n = bodies.length;
        out.push(line.replace(MARK, () => ` <<HEREDOC${n++} `));
        for (const m of marks) {
            const body = [];
            const end = (l) => (m[1] ? l.replace(/^\t+/, '') : l) === m[3];
            while (i + 1 < lines.length && !end(lines[i + 1] ?? '')) {
                i += 1;
                const l = lines[i] ?? '';
                body.push(m[1] ? l.replace(/^\t+/, '') : l);
            }
            i += 1;
            bodies.push(body.length ? `${body.join('\n')}\n` : '');
        }
    }
    return { text: out.join('\n'), bodies };
}
// Words and operators, quotes removed from words; a heredoc is its marker word.
export function lex(text) {
    const tokens = [];
    let cur = null;
    let i = 0;
    const push = () => { if (cur !== null)
        tokens.push({ w: cur }); cur = null; };
    while (i < text.length) {
        const c = text[i] ?? '';
        const next = text[i + 1] ?? '';
        if (c === "'") {
            const j = text.indexOf("'", i + 1);
            cur = (cur ?? '') + text.slice(i + 1, j < 0 ? text.length : j);
            i = j < 0 ? text.length : j + 1;
            continue;
        }
        if (c === '"') {
            let j = i + 1;
            let s = '';
            while (j < text.length && text[j] !== '"') {
                const after = text[j + 1] ?? '';
                if (text[j] === '\\' && j + 1 < text.length && '"\\$`'.includes(after)) {
                    s += after;
                    j += 2;
                }
                else {
                    s += text[j] ?? '';
                    j += 1;
                }
            }
            cur = (cur ?? '') + s;
            i = j + 1;
            continue;
        }
        if (c === '\\' && i + 1 < text.length) {
            if (next !== '\n')
                cur = (cur ?? '') + next;
            i += 2;
            continue;
        }
        if (c === '\n') {
            push();
            tokens.push({ op: ';' });
            i += 1;
            continue;
        }
        if (/\s/.test(c)) {
            push();
            i += 1;
            continue;
        }
        if (c === '#' && cur === null) {
            while (i < text.length && text[i] !== '\n')
                i += 1;
            continue;
        }
        const rest = text.slice(i);
        const redir = rest.match(/^(&>>|&>|>>|>\||>&\d*-?|>|<<<|<<HEREDOC(\d+)|<)/);
        if (redir && (cur === null || /^\d+$/.test(cur))) {
            const fd = cur ?? '';
            const op = redir[1] ?? '';
            cur = null;
            tokens.push({ op: redir[2] !== undefined ? '<<' : op.startsWith('>&') ? '>&' : op, fd, doc: redir[2] !== undefined ? Number(redir[2]) : undefined });
            i += redir[0].length;
            continue;
        }
        const ctl = rest.match(/^(&&|\|\||\|&|\||;|&|\(|\)|\x60|\$\()/);
        if (ctl) {
            const o = ctl[1] ?? '';
            push();
            tokens.push({ op: o === '|&' ? '|' : o });
            i += o.length;
            continue;
        }
        cur = (cur ?? '') + c;
        i += 1;
    }
    push();
    return tokens;
}
// A heredoc and its body, to its closing marker line, taken out of a command the guards judge by its words.
export const dropHeredocs = (command) => command.replace(/<<-?\s*['"]?(\w+)['"]?[\s\S]*?\n\1\b/g, '');
// Each quoted string made empty, so a word inside a quote is never read as a command.
export const blankQuotes = (text) => text.replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, "''");
const REDIRECTS = new Set(['>', '>>', '>|', '&>', '&>>', '<', '<<<']);
const OPENS = new Set(['$(', '(']);
/** The words of each simple command, in the order they run: split where the shell splits (`;`, `&&`, `||`, `|`, `&`, a newline),
 *  never inside a quote, a heredoc body or a backslash-newline (KWB-314, KWB-322). A `$( )`, a backtick or a `( )` runs its own
 *  commands, listed before the command around it, whose words go on after it closes; a redirect's target is no word. */
export function simpleCommands(command) {
    const out = [];
    const open = []; // the words of each command a child shell interrupted
    let words = [];
    let ticked = false;
    const end = () => { if (words.length)
        out.push(words); words = []; };
    const tokens = lex(cutHeredocs(command).text);
    for (let k = 0; k < tokens.length; k += 1) {
        const t = tokens[k];
        if (!t)
            continue;
        if ('w' in t) {
            words.push(t.w);
            continue;
        }
        if (REDIRECTS.has(t.op)) {
            k += 1;
            continue;
        }
        if (t.op === '<<' || t.op === '>&')
            continue;
        const closes = t.op === ')' || (t.op === '`' && ticked);
        if (OPENS.has(t.op) || (t.op === '`' && !ticked)) {
            open.push(words);
            words = [];
            ticked = t.op === '`' || ticked;
            continue;
        }
        if (closes) {
            end();
            words = open.pop() ?? [];
            if (t.op === '`')
                ticked = false;
            continue;
        }
        end();
    }
    end();
    for (const rest of open.reverse())
        if (rest.length)
            out.push(rest);
    return out;
}
/** Each simple command with the folder it runs in: a `cd` applies to every command after it, whatever joins them (KWB-322: a
 *  `cd <wt>;` before a build was not followed, so the build folder was read against the call's cwd). `~` is the home given. */
export function commandsIn(command, cwd, home) {
    let here = cwd;
    const runs = [];
    for (const words of simpleCommands(command)) {
        if (words[0] === 'cd') {
            here = resolve(here, (words[1] ?? home).replace(/^~(?=\/|$)/, home));
            continue;
        }
        runs.push({ words, cwd: here });
    }
    return runs;
}
// The pieces of a command between its control operators.
export function splitCommand(text, opts = {}) {
    const seps = ['&&', '\\|\\|', ';', '\\|'];
    if (opts.newline)
        seps.push('\\n');
    if (opts.background)
        seps.push('(?<![&>])&(?![&>])');
    if (opts.subshell)
        seps.push('\\(', '\\)', '`', '\\$\\(');
    return text.split(new RegExp(seps.join('|')));
}
const MANAGERS = ['npm', 'pnpm', 'yarn', 'bun'];
const INSTALLS = ['i', 'install', 'add'];
// Every `npm|pnpm|yarn|bun install|add` in a command, with the arguments that are not flags.
export function installedPackages(command) {
    const found = [];
    for (const part of splitCommand(dropHeredocs(command))) {
        const w = part.trim().split(/\s+/);
        const at = w.findIndex((x, i) => MANAGERS.includes(w[i - 1] ?? '') && INSTALLS.includes(x));
        if (at < 0)
            continue;
        found.push({ part: part.trim(), packages: w.slice(at + 1).filter((x) => !x.startsWith('-')) });
    }
    return found;
}
