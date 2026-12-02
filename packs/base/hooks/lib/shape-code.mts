// shape-code: what the shape law reads in code beyond literal instances (lib/shape.mts holds the number rule).
//   findSelectorDefs(text, file, shape) -> [{ line, text, concept, name, why, kind: 'selector' }]
//     a function whose name joins a concept word with pick/select/for/first/owner, defined here and not listed as a
//     selector (or the generator, or a constant) of that concept in design/shape.json
//   findUnknownTypes(text, file, shape) -> [{ line, text, concept: null, name, why, kind: 'type' }]
//     a new class/struct/enum whose name holds no concept's word and that looks like an instance container (an index
//     member, or it is made N times in an array): its concept has no row yet; a type in the manifest's "values" is skipped
import { extname } from 'node:path';
import { editWindow } from './edit-window.mts';
import { languageOf } from './languages.mts';
import { conceptOfName, parts, SHAPE_FILE } from './shape.mts';
import type { LoadedShape } from './shape.mts';
import { extPattern } from './source-exts.mts';

export const CODE: RegExp = extPattern('c', 'cpp', 'objc', 'js', 'ts', 'python', 'swift', 'rust', 'go', 'java', 'kotlin', 'csharp');
const KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'sizeof', 'else', 'new', 'delete', 'case', 'throw', 'co_return', 'do', 'function', 'await', 'typeof']);
// The act of picking, never the thing that picks: a "picker" or "selector" is a component, and its accessor picks nothing (KWB-91).
const COMPONENT = /^(?:picker|selector)s?$/;
const PICKS: ReadonlyArray<(p: string) => boolean> = [
  (p) => p.startsWith('pick') && !COMPONENT.test(p),
  (p) => p.startsWith('select') && !COMPONENT.test(p),
  (p) => p.startsWith('owner') || p === 'owning',
  (p) => p === 'for',
  (p) => p === 'first',
];
const ITERATES = new Set(['each', 'all', 'every', 'count', 'num', 'size']);

/** A function defined in a text: its line, its trimmed line and its name. */
export interface Definition { line: number; text: string; name: string }
/** What the shape law finds in code: a selector no manifest row lists, or a container type no manifest row names. */
export interface CodeFinding extends Definition { concept: string | null; kind: 'selector' | 'type'; why: string }

// A C-family function: qualifiers, a return type, the name, its parameters, then a body, a semicolon or the line's end.
const CPP_DEFINITION = new RegExp([
  String.raw`^\s*(?:(?:static|inline|constexpr|consteval|virtual|extern|friend|explicit|const|unsigned|signed|\[\[\w+\]\])\s+)*`,
  String.raw`[A-Za-z_][\w:<>,*&]*\s*[*&]?\s+[*&]?([A-Za-z_]\w*)\s*\([^;{}]*\)\s*`,
  String.raw`(?:const\s*)?(?:noexcept\s*)?(?:override\s*)?(?:->\s*[\w:<>*&\s]+)?\s*(?:\{|;|$)`,
].join(''));

const DEFINITION_RES: readonly RegExp[] = [
  CPP_DEFINITION,
  /\bfunction\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/,
  /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/,
  /^\s*(?:static\s+|async\s+|get\s+)*([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/,
  /^\s*(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(/,
  /^\s*(?:pub\s+)?fn\s+([A-Za-z_]\w*)\s*[<(]/,
];

function definitions(text: string): Definition[] {
  const out: Definition[] = [];
  text.split('\n').forEach((l, i) => {
    for (const [at, re] of DEFINITION_RES.entries()) {
      const name = l.match(re)?.[1];
      if (name === undefined || KEYWORDS.has(name)) continue;
      const first = l.trim().split(/\s+/)[0] ?? '';
      if (at === 0 && KEYWORDS.has(first)) continue;
      out.push({ line: i + 1, text: l.trim(), name });
      break;
    }
  });
  return out;
}

export function findSelectorDefs(text: string, file: string | null | undefined, shape: LoadedShape | null | undefined): CodeFinding[] {
  if (!shape || !CODE.test(file ?? '')) return [];
  const out: CodeFinding[] = [];
  for (const d of definitions(text)) {
    const ps = parts(d.name);
    if (!PICKS.some((f) => ps.some(f)) || ps.some((p) => ITERATES.has(p))) continue;
    const concept = conceptOfName(d.name, shape);
    const c = concept === null ? undefined : shape.concepts[concept];
    if (concept === null || !c) continue;
    if (c.shape !== 'many' || c.selectors.includes(d.name) || c.constants.includes(d.name) || c.generatorName === d.name) continue;
    // a name holding the plural works on every instance (`refillOscillatorsFor` a note): no selector picks one (KWB-339)
    if (ps.some((p) => c.plural.has(p))) continue;
    const listed = c.selectors.length ? `call a listed one (${c.selectors.join(', ')}) or ` : '';
    const rule = `a rule is a named selector: ${listed}add "${d.name}": "<what it picks>" to the ${concept} row's selectors first`;
    out.push({ ...d, concept, kind: 'selector', why: `defines ${d.name}, a selector for ${concept} that ${SHAPE_FILE} does not list — example, rule, or constant? (${rule})` });
  }
  return out;
}

const indentOf = (line: string | undefined): number => (line ?? '').match(/^\s*/)?.[0].length ?? 0;

function bodyOf(lines: readonly string[], i: number, python: boolean): string {
  if (python) {
    const ind = indentOf(lines[i]);
    const body: string[] = [];
    for (let k = i + 1; k < lines.length && ((lines[k] ?? '').trim() === '' || indentOf(lines[k]) > ind); k += 1) body.push(lines[k] ?? '');
    return body.join('\n');
  }
  const rest = lines.slice(i).join('\n');
  const open = rest.indexOf('{');
  if (open < 0) return '';
  let depth = 0;
  for (let k = open; k < rest.length; k += 1) {
    if (rest[k] === '{') depth += 1;
    else if (rest[k] === '}' && --depth === 0) return rest.slice(open, k + 1);
  }
  return rest.slice(open);
}

// The type's own position among its instances: a bare index member, never one named for another thing (`getterIndex` indexes a
// getter, KWB-337), read only at the type's own level, never in a method's body (a loop's or a local's index, KWB-337)
const INDEX_MEMBER: readonly RegExp[] = [
  /\b(?:int|size_t|std::size_t|unsigned|uint\w*|int\w*_t|short|long)\s+(?:index|idx|ix)\s*[;={]/,
  /^\s*(?:index|idx|ix)\s*[:=]/m,
];
const OWN_MEMBER = /\b(?:this|self)\.(?:index|idx|ix)\s*=/;

/** The type's own level of its body: what nested braces (C, C++, JS) or deeper indents (Python) hold is left out. */
function ownLevel(body: string, python: boolean): string {
  if (python) {
    const lines = body.split('\n').filter((l) => l.trim() !== '');
    const top = Math.min(...lines.map(indentOf));
    return lines.filter((l) => indentOf(l) === top).join('\n');
  }
  let depth = 0;
  let out = '';
  for (const ch of body) {
    if (ch === '{') depth += 1;
    if (depth <= 1) out += ch;
    if (ch === '}') depth -= 1;
  }
  return out;
}

// The type is made N times, N a named count: an array of it (std::array, T name[N], a vector of N, Array.from, a list comprehension). An
// array whose name or count holds a known concept word is that concept's (Box slot[4] is per slot, known); a table with a
// filled-in initializer is data, not instances.
// KWB-265: a count named for a limit (kPendingMax, kQueueCapacity, kRingDepth), or an array that is a queue, a ring, a fifo or a pending
// list, holds records up to a capacity: no concept's instances. A count named for what it counts (kMaxVoices) stays instances.
const CAPACITY_COUNT = /(?:Max|Capacity|Cap|Depth)$/;
const CAPACITY_ARRAY = /(?:queue|ring|fifo|pending|backlog)/i;

function madeN(text: string, name: string, shape: LoadedShape): boolean {
  const N = '([A-Za-z_]\\w*|\\d+)';
  const res = [
    // a reference or a pointer to an array is a parameter that takes one, never N made (KWB-338)
    new RegExp(`std::array\\s*<\\s*${name}\\s*,\\s*${N}\\s*>\\s*(?![&*])(\\w*)(\\s*=?\\s*\\{[^}]*)?`, 'g'),
    new RegExp(`\\b${name}\\s+(?<arr>\\w+)\\s*\\[\\s*${N}\\s*\\](\\s*=?\\s*\\{[^}]*)?`, 'g'),
    new RegExp(`std::vector\\s*<\\s*${name}\\s*>\\s*(\\w+)\\s*[({]\\s*${N}\\s*[)}]()`, 'g'),
    new RegExp(`(\\w+)\\s*=\\s*Array\\.from\\(\\s*\\{\\s*length\\s*:\\s*${N}\\s*\\}[^)]*new\\s+${name}\\b()`, 'g'),
    new RegExp(`(\\w+)\\s*=\\s*\\[\\s*${name}\\(.*\\)\\s+for\\s+\\w+\\s+in\\s+range\\(\\s*${N}\\s*\\)()`, 'g'),
  ];
  for (const [at, re] of res.entries()) {
    for (const m of text.matchAll(re)) {
      const [count, arr, init] = at === 0 ? [m[1], m[2], m[3]] : [m[2], m[1], m[3]];
      if (count === undefined || /^\d+$/.test(count)) continue; // a literal size is a capacity or a fixed table; instances are counted by a named count
      if (init && /\{\s*[^}\s]/.test(init)) continue; // a table of values
      if (CAPACITY_COUNT.test(count) || CAPACITY_ARRAY.test(arr ?? '')) continue; // a fixed-capacity queue of records, not instances (KWB-265)
      if (conceptOfName(arr ?? '', shape) || conceptOfName(count, shape)) continue;
      return true;
    }
  }
  return false;
}

const TYPE_LINE = /\b(?:class|struct|enum(?:\s+class|\s+struct)?)\s+(?:\[\[\w+\]\]\s+)?(?:alignas\([^)]*\)\s+)?([A-Za-z_]\w*)\s*(?:final\s*)?(?:extends\s+[\w.]+\s*)?(?::[^;{]*)?(?:\{|$)/;

export function findUnknownTypes(text: string, file: string | null | undefined, shape: LoadedShape | null | undefined): CodeFinding[] {
  if (!shape || !file || !CODE.test(file)) return [];
  const python = /\.py$/i.test(file);
  // A type is defined in code, never in a string or a comment: a fixture in a string is data (KWB-94). Blanking keeps every offset.
  const code = languageOf(extname(file).toLowerCase())?.blank(text) ?? text;
  const lines = code.split('\n');
  const out: CodeFinding[] = [];
  lines.forEach((l, i) => {
    const m = python ? l.match(/^\s*class\s+([A-Za-z_]\w*)/) : l.match(TYPE_LINE);
    const name = m?.[1];
    if (name === undefined || /^\s*(?:\/\/|\*|#)/.test(l) || /\bfriend\b|\btemplate\s*<\s*class\b/.test(l)) return;
    if (conceptOfName(name, shape) || shape.values?.has(name)) return; // a listed value type is not a container (KWB-10)
    const body = bodyOf(lines, i, python);
    const top = ownLevel(body, python);
    const inArray = madeN(code, name, shape);
    // a container of instances: made N times, or holding its own position as a member of its own (KWB-337: never a method's local)
    // a member set through self/this is the type's own wherever it is set (Python sets members in __init__); a bare one only at its level
    if (!inArray && !OWN_MEMBER.test(body) && !INDEX_MEMBER.some((re) => re.test(top))) return;
    const why = `defines ${name}, a container of instances whose concept has no row in ${SHAPE_FILE} — add the row to ${SHAPE_FILE} first ` +
      `(one or many, its generator, its selectors), then build the type; or, if ${name} is a record of values (a run, a task, a row), ` +
      `list it in ${SHAPE_FILE} "values" (KWB-10, KWB-337)`;
    out.push({ line: i + 1, text: l.trim(), concept: null, name, kind: 'type', why });
  });
  return out;
}

// The definitions an edit adds: names defined after it that were not defined before it.
export function addedDefs<D extends { name: string }>(before: string | null | undefined, after: string | null | undefined, find: (text: string) => D[], { window = false }: { window?: boolean } = {}): D[] {
  const part = window && before && after ? editWindow(before, after) : null;
  if (part) {
    // the window's new names, confirmed against the whole old text only when there are any: a name defined elsewhere in it is not new
    const near = addedDefs(part.before, part.after, find);
    return near.length === 0 ? near : addedDefs(before, after, find);
  }
  const had = new Set(find(before ?? '').map((d) => d.name));
  return find(after ?? '').filter((d) => !had.has(d.name));
}
