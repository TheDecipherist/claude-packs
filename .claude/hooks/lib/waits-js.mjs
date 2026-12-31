// waits-js: the JavaScript and TypeScript reader of waits (lib/waits.mts). It reads the structure on the kit's own blanker
// (languages.mts: comments, strings and regex bodies blanked at the same offsets), so it needs no parser package and runs in
// every project: TypeScript's types change no brace, bracket or statement this reader walks.
//   loop: an `await`, or a blocking child process (spawnSync, execSync, execFileSync), in the body of a `for` loop, outside a
//         nested async function. Not a candidate: `for await`; a `while` or `do` loop (its condition reads what the body
//         waited for); a body that leaves early (break, return), sleeps (a poll or a back-off), or carries a value from one
//         item to the next (`x = await f(x)`, `n += ...`).
//   row:  two declarations in a row, each `= await ...`, where the second reads no name the first binds.
import { languageOf } from './languages.mjs';
import { lineAt } from './cpp-scan.mjs';
import { closeOf } from './program-read.mjs';
import { withFix } from './waits.mjs';
const FIXES = {
    loop: 'start the items together: `await Promise.all(items.map(async (x) => ...))`, or a bounded pool where a rate limit applies',
    row: 'start both, then wait once: `const [a, b] = await Promise.all([f(), g()])`',
    test: 'run the tests beside each other', command: 'run the work at once',
};
const WAIT = /\bawait\b|\b(?:spawnSync|execSync|execFileSync)\s*\(/;
const LEAVES = /\b(?:break|return)\b/;
const SLEEPS = /\b(?:sleep|nap|delay|wait|setTimeout|setImmediate)\s*\(|\bspawnSync\(\s*['"]sleep['"]/;
const IMPORT = /=\s*await\s+import\s*\(/;
const IDENT = /[A-Za-z_$][\w$]*/g;
const ASSIGNED = /(?<![\w$.])([A-Za-z_$][\w$]*)\s*(?:\+\+|--|(?:[-+*/%&|^]|\*\*|\?\?|\|\||&&)?=(?![=>]))/g;
const DECLARED = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g;
const DECL_AWAIT = /^[ \t]*(?:export\s+)?(?:const|let|var)\s+([^=]+?)=\s*await\b/gm;
const spaces = (s) => s.replace(/[^\n]/g, ' ');
const blankSpan = (s, from, to) => s.slice(0, from) + spaces(s.slice(from, to)) + s.slice(to);
// The end of an expression that starts at `at`: the first `,` `;` or closing bracket at its own depth.
function expressionEnd(code, at) {
    for (let k = at; k < code.length; k += 1) {
        const c = code[k] ?? '';
        if ('([{'.includes(c)) {
            const close = closeOf(code, k);
            if (close < 0)
                return code.length;
            k = close;
            continue;
        }
        if (',;)]}'.includes(c))
            return k;
    }
    return code.length;
}
// The body of the function a keyword starts at `at` (`function`, `async`, an arrow's `=>`), as [from, to), or null.
function functionBody(code, at) {
    let arrow = code.startsWith('=>', at);
    let k = arrow ? at + 2 : at;
    if (!arrow) {
        const open = code.indexOf('(', k);
        if (open < 0)
            return null;
        const close = closeOf(code, open);
        if (close < 0)
            return null;
        k = close + 1;
        const next = code.slice(k).search(/=>|\{/);
        if (next < 0)
            return null;
        k += next;
        if (code.startsWith('=>', k)) {
            arrow = true;
            k += 2;
        }
    }
    while (/\s/.test(code[k] ?? ''))
        k += 1;
    if (code[k] === '{') {
        const close = closeOf(code, k);
        return close < 0 ? null : [k, close + 1];
    }
    return arrow ? [k, expressionEnd(code, k)] : null;
}
// The text with every nested function's body blanked: async ones only, or all of them.
function withoutFunctions(code, onlyAsync) {
    const starts = onlyAsync ? /\basync\b/g : /\basync\b|\bfunction\b|=>/g;
    let out = code;
    for (const m of code.matchAll(starts)) {
        const at = m[0] === 'async' ? out.slice(m.index).search(/=>|\bfunction\b|\(/) + m.index : m.index;
        const body = functionBody(out, at);
        if (body)
            out = blankSpan(out, body[0], body[1]);
    }
    return out;
}
// The body of the `for` loop whose `(` is at `open`, as [from, to).
function loopBody(code, open) {
    const close = closeOf(code, open);
    if (close < 0)
        return null;
    let k = close + 1;
    while (/\s/.test(code[k] ?? ''))
        k += 1;
    if (code[k] === '{') {
        const end = closeOf(code, k);
        return end < 0 ? null : [k + 1, end];
    }
    const end = code.indexOf(';', k);
    return [k, end < 0 ? code.length : end];
}
// Whether a loop body carries a value from one item to the next: a name declared outside it, assigned in it and read in it.
function carries(body) {
    const own = new Set([...body.matchAll(DECLARED)].map((m) => m[1]));
    return [...body.matchAll(ASSIGNED)].some((m) => {
        const name = m[1] ?? '';
        if (own.has(name))
            return false;
        if (/^(?:\+\+|--|[-+*/%&|^?]|\*\*)/.test(m[0].slice(name.length).trim()))
            return true;
        return (body.match(new RegExp(`(?<![\\w$.])${name.replace(/\$/g, '\\$')}(?![\\w$])`, 'g')) ?? []).length > 1;
    });
}
// Whether a counted loop is not a walk over items: its condition also waits for something (`i < 100 && alive(pid)`, a poll
// with a bound), or it takes its items from a queue (`h = queue.shift()`: a worker of a bounded pool).
const polls = (header) => /&&|\|\|/.test(header.split(';')[1] ?? '') || /\.(?:shift|pop)\s*\(/.test(header);
function loops(code, src) {
    const found = [];
    for (const m of code.matchAll(/\bfor\s*(await\s*)?\(/g)) {
        if (m[1])
            continue;
        const open = m.index + m[0].length - 1;
        const body = loopBody(code, open);
        if (!body || polls(code.slice(open + 1, closeOf(code, open))) || SLEEPS.test(src.slice(body[0], body[1])))
            continue;
        const text = code.slice(body[0], body[1]);
        const waits = withoutFunctions(text, true);
        const plain = withoutFunctions(text, false);
        if (!WAIT.test(waits) || LEAVES.test(plain) || SLEEPS.test(waits) || carries(plain))
            continue;
        found.push({ kind: 'loop', line: lineAt(code, m.index) });
    }
    return found;
}
// The end of a statement that starts at `at`: its `;`, or the end of its last line where the next goes on with no operator.
function statementEnd(code, at) {
    for (let k = at; k < code.length; k += 1) {
        const c = code[k] ?? '';
        if ('([{'.includes(c)) {
            const close = closeOf(code, k);
            if (close < 0)
                return code.length;
            k = close;
            continue;
        }
        if (c === ';')
            return k + 1;
        if (c === '\n') {
            const before = code.slice(at, k).trimEnd();
            const after = code.slice(k).trimStart();
            if (!/[-+*/%&|^=,(?:<>.!]$/.test(before) && !/^[.?:)\]}+\-*/%&|^=,]/.test(after))
                return k;
        }
    }
    return code.length;
}
// The names a declaration's pattern binds: the pattern before its type annotation (a `:` outside its brackets).
function bindsOf(pattern) {
    let depth = 0;
    for (let k = 0; k < pattern.length; k += 1) {
        const c = pattern[k] ?? '';
        if ('([{<'.includes(c))
            depth += 1;
        else if (')]}>'.includes(c))
            depth -= 1;
        else if (c === ':' && depth === 0)
            return new Set(pattern.slice(0, k).match(IDENT) ?? []);
    }
    return new Set(pattern.match(IDENT) ?? []);
}
function rows(code, src) {
    const decls = [...code.matchAll(DECL_AWAIT)].map((m) => ({ at: m.index, end: statementEnd(code, m.index), binds: m[1] ?? '' }));
    const found = [];
    for (let i = 1; i < decls.length; i += 1) {
        const first = decls[i - 1];
        const second = decls[i];
        if (!first || !second || first.end > second.at || code.slice(first.end, second.at).trim().replace(/^;/, '') !== '')
            continue;
        const bound = bindsOf(first.binds);
        const reads = src.slice(second.at, second.end).match(IDENT) ?? [];
        const both = src.slice(first.at, second.end);
        if (SLEEPS.test(both) || (IMPORT.test(src.slice(first.at, first.end)) && IMPORT.test(src.slice(second.at, second.end))))
            continue;
        if (reads.some((r) => bound.has(r)))
            continue;
        found.push({ kind: 'row', line: lineAt(code, second.at + (/^\s*/.exec(code.slice(second.at))?.[0].length ?? 0)) });
    }
    return found;
}
/** The candidate waits of one JavaScript or TypeScript source. */
export function jsWaits(src) {
    const lang = languageOf('.ts');
    const code = lang ? (lang.structure ?? lang.blank)(src) : src;
    return withFix([...loops(code, src), ...rows(code, src)].sort((a, b) => a.line - b.line), FIXES);
}
export const jsReader = {
    name: 'JavaScript and TypeScript',
    exts: ['.js', '.mjs', '.cjs', '.jsx', '.ts', '.mts', '.cts', '.tsx'],
    read: (sources) => sources.map(jsWaits),
};
