// program-flow: which string literals of a program are only recorded, not written (KWB-517). A program that writes to a path it
// cannot resolve makes every path-like literal a write (program-named.mts); a literal that only sits in a list or a dict the program
// builds (`'side_by_sides': ['build/evidence/a.md']`) and feeds no write's path is not one. A plain `k = 'a/b'` or a call's argument
// stays a guess: it may be the path in disguise.
// A literal feeds a path when it is in the path's expression, or in a statement that binds a name that expression uses (an assignment,
// a loop, a `with ... as`, a statement that calls a method on it, as `paths.append(x)`), followed through the names it uses in turn.
// A name is looked up in the function it is used in (by indentation, as Python scopes), then outward. A function's parameter is
// filled by that function's calls; a function whose result is in the path feeds it what it returns; a lambda or an arrow is opaque:
// the answer is null, every literal, as before.
import { handedLiterals } from './program-handed.mjs';
const LIT = /\x01(\d+)\x02/g;
const CHAIN = /[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*/g;
const DEF = /^(?:async\s+)?(?:def|function|sub)\s+([A-Za-z_$][\w$]*)\s*\(/;
const OPAQUE = /\blambda\b|=>|\bfunction\b/;
const BINDER = /^(?:for|foreach|with|async\s+(?:for|with))\b/;
// words of the languages that are no name a value is bound to
const KEYWORDS = new Set(('in for if else elif not and or is None True False return with as while def lambda import from try except finally raise yield await async class ' +
    'pass break continue del global nonlocal assert new this null undefined true false let const var of typeof instanceof foreach do then end nil my our sub function unless until case switch').split(' '));
const escape = (name) => name.replace(/[$.]/g, '\\$&');
// the text before the first `=` outside brackets that is no comparison or arrow, and the text after it
function splitAssign(s) {
    let depth = 0;
    for (let k = 0; k < s.length; k += 1) {
        const c = s[k] ?? '';
        if ('([{'.includes(c))
            depth += 1;
        else if (')]}'.includes(c))
            depth -= 1;
        else if (c === '=' && depth === 0 && s[k + 1] !== '=' && s[k + 1] !== '>' && !'=!<>'.includes(s[k - 1] ?? ''))
            return [s.slice(0, k).replace(/[+\-*/|&%]$/, ''), s.slice(k + 1)];
    }
    return null;
}
// Each statement's function: the index of the `def` statement it is indented under, -1 at the top (code with no indentation is all top).
function scopesOf(code, stmts) {
    const open = [];
    const out = [];
    let from = 0;
    stmts.forEach((s, i) => {
        const at = code.indexOf(s, from);
        from = at < 0 ? from : at + s.length;
        const line = at < 0 ? '' : code.slice(code.lastIndexOf('\n', at - 1) + 1, at);
        const indent = /^\s*$/.test(line) ? line.length : 0;
        while (open.length && indent <= (open.at(-1)?.indent ?? -1))
            open.pop();
        out.push(open.at(-1)?.def ?? -1);
        if (DEF.test(s))
            open.push({ indent, def: i });
    });
    return out;
}
/** The indexes of the literals (written \x01n\x02 in the scanned code) that feed the given path expressions, or null for all of them. */
export function feedingLiterals(stmts, scopes, exprs) {
    const lits = new Set();
    const seen = new Set();
    const queue = exprs.map((x) => ({ expr: x.expr, scope: scopes[x.at] ?? -1 }));
    const bound = (name, scope) => {
        const word = new RegExp(`(?<![\\w$.])${escape(name)}(?![\\w$])`);
        const method = new RegExp(`^${escape(name)}(?:\\.[\\w$]+)*\\s*(?:\\[[^\\]]*\\]\\s*)*\\.\\w+\\s*\\(`);
        const hits = [];
        stmts.forEach((s, i) => {
            if (scopes[i] !== scope || !word.test(s))
                return;
            const a = splitAssign(s);
            if (DEF.exec(s)?.[1] === name || (!DEF.test(s) && ((a && word.test(a[0])) || BINDER.test(s) || method.test(s))))
                hits.push(i);
        });
        // the parameters of the function this scope is
        if (scope >= 0 && word.test(stmts[scope] ?? ''))
            hits.push(scope);
        return hits.length ? hits : null;
    };
    for (let item = queue.pop(); item !== undefined; item = queue.pop()) {
        for (const m of item.expr.matchAll(LIT))
            lits.add(Number(m[1]));
        for (const m of item.expr.matchAll(CHAIN)) {
            for (const name of new Set([m[0], m[0].split('.')[0] ?? m[0]])) {
                if (KEYWORDS.has(name))
                    continue;
                for (let scope = item.scope;; scope = scopes[scope] ?? -1) {
                    const key = `${scope}:${name}`;
                    const hits = bound(name, scope);
                    if (hits && !seen.has(key)) {
                        seen.add(key);
                        for (const i of hits) {
                            const s = stmts[i] ?? '';
                            const def = DEF.exec(s);
                            if (def?.[1] === name)
                                queue.push(...stmts.flatMap((r, k) => (scopes[k] === i && /^return\b/.test(r) ? [{ expr: r, scope: i }] : []))); // what the function returns
                            else if (def)
                                queue.push(...stmts.flatMap((r, k) => (!DEF.test(r) && new RegExp(`(?<![\\w$.])${escape(def[1] ?? '')}\\s*\\(`).test(r) ? [{ expr: r, scope: scopes[k] ?? -1 }] : []))); // its calls fill the parameter
                            else if (OPAQUE.test(s))
                                return null;
                            else {
                                const a = splitAssign(s);
                                queue.push({ expr: a && new RegExp(`(?<![\\w$.])${escape(name)}(?![\\w$])`).test(a[0]) ? a[1] : s, scope: scopes[i] ?? -1 });
                            }
                        }
                    }
                    if (hits || scope < 0)
                        break;
                }
            }
        }
    }
    return lits;
}
/** The indexes of the literals that sit inside a list or a dict literal of the scanned code (a subscript is none). */
function collected(code) {
    const inside = new Set();
    const stack = [];
    for (let k = 0; k < code.length; k += 1) {
        const c = code[k] ?? '';
        if (c === '[')
            stack.push(/[\w$)\]\x02]\s*$/.test(code.slice(0, k)) ? 'index' : '[');
        else if (c === '{')
            stack.push('{');
        else if (c === '(')
            stack.push('(');
        else if (')]}'.includes(c))
            stack.pop();
        else if (c === '\x01') {
            const m = /^\x01(\d+)\x02/.exec(code.slice(k));
            if (m && (stack.at(-1) === '[' || stack.at(-1) === '{'))
                inside.add(Number(m[1]));
        }
    }
    return inside;
}
// the value given to a record's field: `r['evidence'] = 'a/b'` (KWB-594)
const FIELD = /^[A-Za-z_$][\w$.]*(?:\s*\[\s*\x01\d+\x02\s*\])+\s*=\s*\x01(\d+)\x02\s*;?$/;
const BLOCK = /^(?:if|elif|else|for|while|try|except|finally|def|class|match|async)\b|^@/;
/** True where `name`'s value at each statement is its last plain assignment: a python program with no block and no function
 *  (a comprehension binds nothing outside itself), and nothing but `name = ...` binding it (KWB-594). */
export function straightLine(stmts, name, lang) {
    if (lang !== 'python')
        return false;
    const word = `(?<![\\w.])${escape(name)}(?![\\w])`;
    // bound another way: unpacked, chained, by `as`, by `:=`
    const other = new RegExp(`^[^=(\\x01]*(?:${word}[^=(\\x01]*,|,[^=(\\x01]*${word})[^=(\\x01]*=(?!=)|=\\s*${word}\\s*=(?!=)|\\bas\\s+${word}|${word}\\s*:=`);
    return !stmts.some((s) => BLOCK.test(s) || /\blambda\b/.test(s) || other.test(s));
}
/** The literals a guess must leave out, of those that feed none of the unresolved paths: the ones in a list or dict the program
 *  builds, a record's field (KWB-594), and the ones it only runs or hands to imported code (KWB-565). */
export function recordedLiterals(code, stmts, exprs, lang) {
    const feeding = feedingLiterals(stmts, scopesOf(code, stmts), exprs);
    if (feeding === null)
        return new Set();
    const fields = stmts.flatMap((s) => { const m = FIELD.exec(s); return m ? [Number(m[1])] : []; });
    const listed = new Set([...collected(code), ...fields, ...handedLiterals(code, stmts, lang)]);
    for (const i of feeding)
        listed.delete(i);
    return listed;
}
