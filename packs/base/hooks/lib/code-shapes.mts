// Repeated code, read statement by statement (0.24.0; measured on Stellix, where one line holds many statements and the copies are helpers,
// gate readers and hand-written tables, not whole classes). Names, numbers and strings are stripped, so a copy with other names reads the same:
//   setup   one object configured statement by statement: the members set on it, in order
//   run     a run of statements with one shape: a copy of code, whole or in part, wherever it sits
//   rows    one call repeated with other arguments: a table written as code
// Data rows, includes, imports and macros are no statements here: a table is already what the law asks for.
//   statementsOf(text, lang) -> [{ tokens, shape, line, end }]     codeShapes(text, ext) -> [{ id, kind, line, end, what, nodes }]
//   parametersOf(id, a, b, ext) -> what differs between two copies: the parameters of the one template.
import { shortHash } from './hash.mts';
import { languageOf } from './languages.mts';
import type { Language } from './languages.mts';

/** One token of a statement: its text and where it sits in the blanked source. */
export interface Token { t: string; at: number; to: number }
/** One statement that does something: its tokens, its shape (names and numbers stripped), and the lines it spans. */
export interface Statement { tokens: Token[]; shape: string; line: number; end: number }
/** One repeated stretch: a `setup`, a `run` or `rows`. A run also says where its window starts in the statement list (`at`). */
export interface CodeShape { id: string; kind: 'setup' | 'run' | 'rows'; line: number; end: number; at?: number; what: string; nodes: number }

const TOKEN = /"\s*"|'\s*'|->|::|[A-Za-z_]\w*|\d[\w.']*|\S/g;
const TEXT_BLOCK = /\x60(?:\\[\s\S]|[^\x60\\])*\x60/g;   // a JS template string is text: CSS or HTML, read by the markup reader
const KEYWORDS: ReadonlySet<string> = new Set(`if else for while do switch case default break continue return const constexpr static inline auto void int float double bool char
  unsigned long short struct class enum namespace template typename public private protected virtual override final new delete this true false nullptr
  sizeof noexcept function let var async await export of in def elif pass yield lambda with as try except finally raise not and or None True False self
  func fn impl pub mut match loop then end elsif unless local nil fi done esac`.split(/\s+/));
const MIN_STATEMENTS = 4;   // with the language's minTokens, about four lines of code: below this, unrelated code has one shape by chance
const MIN_ROWS = 6;
const MIN_TAIL = 3;   // a run that goes on into the next definition holds this much of the one before it (KWB-659)
const SETUP_MEMBERS = 3;   // distinct members set on one receiver in a row: below this, a set-up says nothing of a copy

const isName = (t: string | undefined): boolean => t !== undefined && /^[A-Za-z_]/.test(t) && !KEYWORDS.has(t);
const stripped = (t: string): string => (KEYWORDS.has(t) ? t : /^[A-Za-z_]/.test(t) ? 'i' : /^\d/.test(t) ? 'n' : /^["']/.test(t) && t.length > 1 ? 's' : t);
// A shell line is a command: the command and its flags are its shape, its arguments are what differs.
const strippedWord = (t: string, i: number): string => (i === 0 || t.length === 1 || KEYWORDS.has(t) || /^-/.test(t) ? t : /=/.test(t) ? 'k=v' : 'w');
const shapeOf = (words: string[], lang: Language): string => (lang.commands ? words.map(strippedWord) : words.map(stripped)).join(' ');
const CONTINUES = /^(?:\\|,|\+|&|\||\.|\(|\[|=)$/;
// a brace after one of these opens a value, not a block: `x = {`, `return {`, `f(a, {`, `{ key: {`, `c ? {`
const EXPR_BEFORE = /^(?:=|return|,|\(|\[|:|\?)$/;
// a brace after one of these opens a body, a block wherever it stands: a lambda's or a function's (`) {`, `=> {`, `noexcept {`)
const BLOCK_BEFORE = /^(?:\)|\]|=>|>|mutable|noexcept|override|final|const|else|do|try)$/;   // `=>` reaches here as `=` then `>`; `[&] {` a lambda's
const hashOf = (s: string): string => shortHash(s, 16);
const lineAt = (starts: readonly number[], offset: number): number => {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if ((starts[mid] ?? 0) <= offset) lo = mid; else hi = mid - 1; }
  return lo + 1;
};
const blank = (m: string): string => m.replace(/[^\n]/g, ' ');

/** Every statement that does something: it calls or assigns, or in shell runs a command. A row of a table does neither. */
/** `valueBraces`: read a brace inside an expression as part of its statement (code-shape's count, KWB-238). The copy detectors
 *  keep every brace a boundary: merging a braced initializer into its statement shortened real copies below their run (four
 *  right template-law refusals lost in supernova2_monitor's replay), so they read statements as before. */
export function statementsOf(text: string, lang: Language, { valueBraces = false }: { valueBraces?: boolean } = {}): Statement[] {
  const code = (lang.structure ?? lang.blank)(text).replace(lang.notCode ?? /^$^/gm, blank).replace(TEXT_BLOCK, blank);
  const starts = [0];
  for (let i = code.indexOf('\n'); i !== -1; i = code.indexOf('\n', i + 1)) starts.push(i + 1);
  const out: Statement[] = [];
  let tokens: Token[] = [];
  let depth = 0;
  const close = (): void => {
    const words = tokens.map((t) => t.t);
    const isCode = lang.commands ? words.length >= 2 : words.some((t) => t === '(' || t === '=');
    const first = tokens.find((t) => /^[A-Za-z_\d"'*&]/.test(t.t)) ?? tokens[0];   // its line is where its first word is: the `),` a lambda's call leaves behind is the end of the last line, not this statement's start (KF-27)
    const lastToken = tokens.at(-1);
    if (first && lastToken && tokens.length >= (lang.commands ? 2 : 3) && words.some(isName) && isCode) {
      out.push({ tokens, shape: shapeOf(words, lang), line: lineAt(starts, first.at), end: lineAt(starts, lastToken.at) });
    }
    tokens = [];
  };
  let last = 0;
  // each open brace's kind: a block, or part of an expression (a braced initializer, an object literal, a destructured
  // parameter), which is one value of its statement and ends nothing (KWB-238: 14 of code-shape's wrong refusals)
  const braces: boolean[] = [];
  for (const m of code.matchAll(lang.token ?? TOKEN)) {
    const t = m[0];
    const at = m.index ?? 0;
    const prev = tokens.at(-1);
    if (lang.lines && depth === 0 && prev && code.slice(last, at).includes('\n') && !CONTINUES.test(prev.t) && t !== '.') close();
    tokens.push({ t, at, to: at + t.length });
    last = at + t.length;
    const dataBrace = lang.braces === false && (t === '{' || t === '}'); // a Python set or dict is one value, not a block (KF-14)
    const before = prev?.t ?? '';
    // a type's brace inside an expression is a value too: `x = std::int32_t {a} + b`, the right side of an assignment (KWB-356)
    const castBrace = isName(before) && tokens.some((tk) => tk.t === '=' || tk.t === 'return');
    const exprOpen = valueBraces && t === '{' && !dataBrace && !BLOCK_BEFORE.test(before) && (depth > 0 || EXPR_BEFORE.test(before) || castBrace);
    const exprClose = t === '}' && !dataBrace && braces.pop() === true;
    if (t === '{' && !dataBrace) braces.push(exprOpen);
    if (t === '(' || t === '[' || (dataBrace && t === '{') || exprOpen) depth += 1;
    else if (t === ')' || t === ']' || (dataBrace && t === '}') || exprClose) depth = Math.max(depth - 1, 0);
    if ((t === ';' && depth === 0) || (!dataBrace && !exprOpen && !exprClose && (t === '{' || t === '}'))) close();
  }
  close();
  return out;
}

interface SetupRun { name: string; members: string[]; line: number; end: number }

// Runs of statements on one receiver: `cutoff.setRange (...); cutoff.setValue (...); addAndMakeVisible (cutoff);`
function setupShapes(list: readonly Statement[], lang: Language): CodeShape[] {
  const out: CodeShape[] = [];
  const state: { run: SetupRun | null } = { run: null };
  const flush = (): void => {
    const run = state.run;
    // three members at least: two (prepare and reset, setU and setF) are a part's life cycle or a register's write, set on any part (KWB-345)
    if (run && new Set(run.members).size >= SETUP_MEMBERS) out.push({ id: `o:${lang.name}:${run.members.join(',')}`, kind: 'setup', line: run.line, end: run.end, what: run.name, nodes: run.members.length });
    state.run = null;
  };
  for (const s of list) {
    const [a, dot, b, c, d] = s.tokens.map((t) => t.t);
    const on = (dot === '.' || dot === '->') && isName(a) && isName(b);
    const open = state.run;
    const passed = open !== null && dot === '(' && (b === open.name || (b === '&' && c === open.name)) && (d === ')' || c === ')');
    if (open && on && open.name === a && b !== undefined) { open.members.push(b); open.end = s.end; }
    else if (open && passed) { open.members.push(`${a}()`); open.end = s.end; }
    else { flush(); if (on && a !== undefined && b !== undefined) state.run = { name: a, members: [b], line: s.line, end: s.end }; }
  }
  flush();
  return out;
}

// The window that starts at i: enough statements and tokens to be code, not chance; null when the rest of the file is too short.
function windowAt(list: readonly Statement[], i: number, lang: Language): Statement[] | null {
  let tokens = 0;
  for (let j = i; j < list.length; j += 1) {
    tokens += list[j]?.tokens.length ?? 0;
    if (tokens >= lang.minTokens && j - i + 1 >= MIN_STATEMENTS) return list.slice(i, j + 1);
  }
  return null;
}

const DECL_MODIFIERS: ReadonlySet<string> = new Set(['inline', 'static', 'export', 'extern']);
const CONSTANT_NAME = /^(?:k[A-Z0-9]\w*|[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*)$/;
/** A named constant's declaration: `constexpr`/`constinit` anything, `const` of a constant's name (kName, NAME), or a module
 *  constant (`NAME = ...`). A block of them is data named once, never a copy of another file's constants (KWB-343). */
function isConstantDecl(s: Statement): boolean {
  const ts = s.tokens.map((t) => t.t);
  let i = 0;
  while (DECL_MODIFIERS.has(ts[i] ?? '')) i += 1;
  if (ts[i] === 'constexpr' || ts[i] === 'constinit') return true;
  const eq = ts.indexOf('=');
  if (eq < 1) return false;
  const name = ts[eq - 1] ?? '';
  return (ts[i] === 'const' || eq === i + 1) && CONSTANT_NAME.test(name) && name.length > 1;
}

const texts = (s: Statement | undefined): string[] => s?.tokens.map((t) => t.t) ?? [];
const isMainGuard = (s: Statement): boolean => { const ts = texts(s); return ts[0] === 'if' && ts[1] === '__name__'; };
const isDefHeader = (s: Statement): boolean => ['def', 'function'].includes(texts(s)[0] ?? '');
const returnsOneCall = (s: Statement | undefined): boolean => { const ts = texts(s); return ts[0] === 'return' && isName(ts[1]) && ts[2] === '(' && ts.at(-1) === ')'; };

/** The statements a copy is read from. Left out: a named constant, a script's `__main__` guard with the call under it, and a function
 *  whose one statement returns a call: each is the template's use, never its body (KWB-343, KWB-344: a script's one-call `main` of
 *  the shared helper, with its own constants, read as a copy of its twin). */
function runList(list: readonly Statement[]): Statement[] {
  const out: Statement[] = [];
  for (let i = 0; i < list.length; i += 1) {
    const s = list[i];
    if (!s || isConstantDecl(s) || isInterfaceDecl(s)) continue;
    if (isMainGuard(s) || (isDefHeader(s) && returnsOneCall(list[i + 1]) && isDefOrEnd(list, i + 2))) { i += 1; continue; }
    out.push(s);
  }
  return out;
}
/** Whether the statement at i starts another definition, a guard, or the text has ended: the function before it had one statement. */
/** What a base class makes every derived class declare: an `override` member and an `explicit` constructor. Two types of one
 *  interface share these by its law, never as a copy (KWB-361, vsynthgt KF-950: MicChain against VintageVocoder, both fx::Effect). */
const isInterfaceDecl = (s: Statement): boolean => { const ts = texts(s); return ts.includes('override') || ts[0] === 'explicit'; };
/** A window that opens on the last line or two of one function and goes on into the next: those lines, the next header and its
 *  usual opening are the common shape of any two scripts, never a copy (KWB-659). The run from the header itself is still read. */
const onlyTail = (w: readonly Statement[]): boolean => { const at = w.findIndex(isDefHeader); return at > 0 && at < MIN_TAIL; };
const isDefOrEnd = (list: readonly Statement[], i: number): boolean => { const s = list[i]; return !s || isDefHeader(s) || isMainGuard(s); };

function runShapes(all: readonly Statement[], lang: Language): CodeShape[] {
  const list = runList(all);
  const out: CodeShape[] = [];
  for (let i = 0; i < list.length; i += 1) {
    const w = windowAt(list, i, lang);
    const first = w?.[0];
    const last = w?.at(-1);
    if (!w || !first || !last) break;
    if (new Set(w.map((s) => s.shape)).size * 2 < w.length) continue;   // one statement again and again is rows, not a run
    if (w.every(isConstantDecl) || onlyTail(w)) continue;   // a block of named constants of their own values (KWB-343)
    out.push({ id: `r:${hashOf(`${lang.name} ${w.map((s) => s.shape).join(' ')}`)}`, kind: 'run', line: first.line, end: last.end, at: i, what: 'this code', nodes: w.length });
  }
  return out;
}

// One function called again and again on other arguments, in a row.
function rowShapes(list: readonly Statement[], lang: Language): CodeShape[] {
  const out: CodeShape[] = [];
  // A language whose calls are methods says so: `app.route (...)` six times is a table too, on one receiver.
  const method = (s: Statement): boolean => Boolean(lang.methodRows) && ['.', '::'].includes(s.tokens[1]?.t ?? '') && s.tokens[3]?.t === '(' && isName(s.tokens[2]?.t);
  const callee = (s: Statement): string | null => ((lang.commands || s.tokens[1]?.t === '(' || method(s)) && isName(s.tokens[0]?.t) ? `${s.tokens.slice(0, method(s) ? 3 : 1).map((t) => t.t).join('')} ${s.shape}` : null);
  for (let i = 0; i < list.length;) {
    const head = list[i];
    const key = head ? callee(head) : null;
    let j = i + 1;
    while (key && j < list.length && callee(list[j] as Statement) === key) j += 1;
    const tail = list[j - 1];
    if (head && tail && key && j - i >= MIN_ROWS) out.push({ id: `t:${j - i}:${key}`, kind: 'rows', line: head.line, end: tail.end, what: `${key.split(' ')[0]} (...)`, nodes: j - i });
    i = j;
  }
  return out;
}

/** Every repeated stretch of the text, in the language of its extension; none for a language the table does not read. */
export function codeShapes(text: string, ext: string): CodeShape[] {
  const lang = languageOf(ext);
  if (!lang) return [];
  const list = statementsOf(text, lang);
  return [...setupShapes(list, lang), ...runShapes(list, lang), ...rowShapes(list, lang)];
}

function windowOf(id: string, text: string, lang: Language): Statement[] {
  const all = statementsOf(text, lang);
  const list = runList(all);   // the list runShapes reads, so `at` indexes the same statements
  const at = runShapes(all, lang).find((s) => s.id === id)?.at;
  return at === undefined ? [] : windowAt(list, at, lang) ?? [];
}

/** What differs between two copies of one run, as written: those are the template's parameters. None: the copy moves as it is. */
export function parametersOf(id: string, textA: string, textB: string, ext: string): string[] {
  const lang = languageOf(ext);
  if (!lang) return [];
  const flat = (text: string): string[] => windowOf(id, text, lang).flatMap((s) => s.tokens.map((t) => text.slice(t.at, t.to)));
  const a = flat(textA);
  const b = flat(textB);
  const pairs: string[] = [];
  a.forEach((x, i) => { const y = b[i]; if (y !== undefined && x !== y) pairs.push(`${x} / ${y}`); });
  return [...new Set(pairs)];
}
