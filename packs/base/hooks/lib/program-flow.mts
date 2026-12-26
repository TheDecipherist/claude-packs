// program-flow: which string literals of a program feed the path of a write the reader could not work out (KWB-517). A program that
// writes to a path it cannot resolve makes every path-like literal a write (program-named.mts); a literal that only sits in a list
// or a dict the program records (`'side_by_sides': ['build/evidence/a.md']`) feeds no write's path and is not one. A literal feeds a
// path when it is in the path's expression, or in a statement that binds a name that expression uses (an assignment, a loop, a
// `with ... as`, a method called on it). Where a name comes in from outside the program's own statements (a function's parameter,
// a lambda's), the call that fills it could name any literal: the answer is null, every literal, as before.
const LIT = /\x01(\d+)\x02/g;
const CHAIN = /[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*/g;
const HEADER = /^(?:async\s+)?(?:def|function|sub)\b|\blambda\b|=>|\bfunction\b/;
const BINDER = /^(?:for|foreach|with|async\s+(?:for|with))\b/;

// the text before the first `=` outside brackets that is no comparison or arrow, and the text after it
function splitAssign(s: string): [string, string] | null {
  let depth = 0;
  for (let k = 0; k < s.length; k += 1) {
    const c = s[k] ?? '';
    if ('([{'.includes(c)) depth += 1;
    else if (')]}'.includes(c)) depth -= 1;
    else if (c === '=' && depth === 0 && s[k + 1] !== '=' && s[k + 1] !== '>' && !'=!<>'.includes(s[k - 1] ?? '')) return [s.slice(0, k).replace(/[+\-*/|&%]$/, ''), s.slice(k + 1)];
  }
  return null;
}

const escape = (name: string): string => name.replace(/[$.]/g, '\\$&');

/** The indexes of the literals (written \x01n\x02 in the scanned code) that feed the given path expressions, or null for all of them. */
export function feedingLiterals(stmts: readonly string[], exprs: readonly string[]): Set<number> | null {
  const lits = new Set<number>();
  const seen = new Set<string>();
  const queue = [...exprs];
  for (let e = queue.pop(); e !== undefined; e = queue.pop()) {
    for (const m of e.matchAll(LIT)) lits.add(Number(m[1]));
    for (const m of e.matchAll(CHAIN)) {
      for (const name of new Set([m[0], m[0].split('.')[0] ?? m[0]])) {
        if (seen.has(name)) continue;
        seen.add(name);
        const word = new RegExp(`(?<![\\w$.])${escape(name)}(?![\\w$])`);
        const method = new RegExp(`(?<![\\w$.])${escape(name)}(?:\\.[\\w$]+)*\\s*(?:\\[[^\\]]*\\]\\s*)*\\.\\w+\\s*\\(`);
        for (const s of stmts) {
          if (!word.test(s)) continue;
          if (new RegExp(`^(?:async\\s+)?(?:def|function|sub|class)\\s+${escape(name)}\\b`).test(s) || HEADER.test(s)) return null;
          const a = splitAssign(s);
          if (a && word.test(a[0])) queue.push(a[1]);
          else if (BINDER.test(s) || method.test(s)) queue.push(s);
        }
      }
    }
  }
  return lits;
}
