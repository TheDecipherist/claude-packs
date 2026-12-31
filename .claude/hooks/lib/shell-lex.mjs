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
//   commandsWithInput(command) -> [{ words, input }]   the same, each with the text on its stdin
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
/** The index just past the `)` that closes a `$(` opened before `i`: its own quotes, nested `$( )` and parens close nothing of the
 *  string around it (KWB-392). The text's length when it never closes. */
function pastSubstitution(text, i) {
    let depth = 1;
    let j = i;
    while (j < text.length && depth > 0) {
        const c = text[j] ?? '';
        if (c === '\\')
            j += 2;
        else if (c === "'") {
            const e = text.indexOf("'", j + 1);
            j = e < 0 ? text.length : e + 1;
        }
        else if (c === '"')
            j = pastDouble(text, j + 1);
        else {
            depth += c === '(' ? 1 : c === ')' ? -1 : 0;
            j += 1;
        }
    }
    return Math.min(j, text.length);
}
/** The index just past the `"` that closes a double-quoted string opened before `i`, skipping each `$( )` and backtick inside it. */
function pastDouble(text, i) {
    let j = i;
    while (j < text.length && text[j] !== '"') {
        if (text[j] === '\\')
            j += 2;
        else if (text[j] === '$' && text[j + 1] === '(')
            j = pastSubstitution(text, j + 2);
        else if (text[j] === '\x60') {
            const e = text.indexOf('\x60', j + 1);
            j = e < 0 ? text.length : e + 1;
        }
        else
            j += 1;
    }
    return Math.min(j + 1, text.length);
}
// Words and operators, quotes removed from words; a heredoc is its marker word. A word with `$( )` or backticks inside its double
// quotes lists their command texts in `subs`, for simpleCommands to read as commands of their own.
export function lex(text) {
    const tokens = [];
    let cur = null;
    let subs = [];
    let i = 0;
    const push = () => { if (cur !== null)
        tokens.push(subs.length ? { w: cur, subs } : { w: cur }); cur = null; subs = []; };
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
                    continue;
                }
                const tick = text[j] === '\x60';
                const end = tick ? text.indexOf('\x60', j + 1) + 1 || text.length : text[j] === '$' && after === '(' ? pastSubstitution(text, j + 2) : j;
                if (end > j) {
                    s += text.slice(j, end);
                    subs.push(text.slice(j + (tick ? 1 : 2), end - 1));
                    j = end;
                    continue;
                }
                s += text[j] ?? '';
                j += 1;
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
        // `<( )` and `>( )` open a child shell, as `$( )` does, and are no redirect (KWB-653)
        if (/^[<>]\(/.test(rest)) {
            push();
            tokens.push({ op: '$(' });
            i += 2;
            continue;
        }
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
/** What a command hands on through a pipe, where the text itself says: a `cat` or `tee` of its own stdin, or an `echo`. */
function piped({ words, input }) {
    const [exe, ...args] = words;
    if (exe === 'echo')
        return `${args.filter((a) => !/^-[neE]+$/.test(a)).join(' ')}\n`;
    if (exe === 'tee' || (exe === 'cat' && args.every((a) => a.startsWith('-'))))
        return input;
    return null;
}
/** Each simple command, in the order they run: split where the shell splits (`;`, `&&`, `||`, `|`, `&`, a newline), never inside a
 *  quote, a heredoc body or a backslash-newline (KWB-314, KWB-322). A `$( )`, a backtick or a `( )` runs its own commands, listed
 *  before the command around it, whose words go on after it closes; a redirect's target is no word. A heredoc's body is its
 *  command's input, never words of a command (KWB-599). */
export function commandsWithInput(command) {
    const { text, bodies } = cutHeredocs(command);
    return walk(text, bodies);
}
function walk(text, bodies) {
    const out = [];
    const open = []; // each command a child shell interrupted
    let now = { words: [], input: null };
    let ticked = false;
    const end = (pipe = false) => {
        const carried = pipe ? piped(now) : null;
        if (now.words.length)
            out.push(now);
        now = { words: [], input: carried };
    };
    const tokens = lex(text);
    for (let k = 0; k < tokens.length; k += 1) {
        const t = tokens[k];
        if (!t)
            continue;
        if ('w' in t) {
            for (const sub of t.subs ?? [])
                out.push(...walk(sub, bodies));
            now.words.push(t.w);
            continue;
        }
        if (REDIRECTS.has(t.op)) {
            const next = tokens[k + 1];
            if (t.op === '<<<' && next && 'w' in next)
                now.input = `${next.w}\n`;
            if (next && 'w' in next)
                k += 1; // `< <(cmd)`: the substitution after a redirect is still read
            continue;
        }
        if (t.op === '<<') {
            now.input = t.doc === undefined ? null : (bodies[t.doc] ?? null);
            continue;
        }
        if (t.op === '>&')
            continue;
        const closes = t.op === ')' || (t.op === '`' && ticked);
        if (OPENS.has(t.op) || (t.op === '`' && !ticked)) {
            open.push(now);
            now = { words: [], input: null };
            ticked = t.op === '`' || ticked;
            continue;
        }
        if (closes) {
            end();
            now = open.pop() ?? { words: [], input: null };
            if (t.op === '`')
                ticked = false;
            continue;
        }
        end(t.op === '|');
    }
    end();
    for (const rest of open.reverse())
        if (rest.words.length)
            out.push(rest);
    return out;
}
/** The words of each simple command (commandsWithInput without what is on its stdin). */
export const simpleCommands = (command) => commandsWithInput(command).map((c) => c.words);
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
