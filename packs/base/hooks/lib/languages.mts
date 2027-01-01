// One row per language, for the statement reader (0.25.0: every language, because AI writes the same thing over and over). A row says how
// to blank a file's comments and strings, where a statement ends, what is not code, and how a function is defined. A new language is one row.
//   languageOf(ext) -> the row, or null                 ALL_CODE: every extension the table reads
import { blankCode } from './cpp-scan.mts';
import { blankRust, ownDefinitions, withoutTests } from './rust-scan.mts';
import { EXTS_OF } from './source-exts.mts';

/** One language's row: how to blank comments and strings, where a statement ends, what is not code, how a function is defined. */
export interface Language {
  name: string;
  exts: readonly string[];
  blank: (src: string) => string;
  /** The blanker a reader of structure uses (statementsOf), when it differs from `blank`: JavaScript's blanks a regex literal's body too. */
  structure?: (src: string) => string;
  lines?: boolean;
  braces?: boolean;
  commands?: boolean;
  methodRows?: boolean;
  token?: RegExp;
  notCode?: RegExp;
  minTokens: number;
  define?: RegExp;
  withoutTests?: (code: string) => string;
  ownDefinitions?: (code: string) => string;
}

interface BlankerOptions {
  line?: readonly string[];
  block?: readonly (readonly [string, string])[];
  quotes?: readonly string[];
  raw?: readonly string[];
  hashWord?: boolean;
  heredoc?: boolean;
}

const spaces = (s: string): string => s.replace(/[^\n]/g, ' ');

// A blanker for a language with no blanker of its own: comments go, strings keep their quotes so they stay one token, at the same offsets.
function blanker({ line = [], block = [], quotes = ['"', "'"], raw = [], hashWord = false, heredoc = false }: BlankerOptions): (src: string) => string {
  const opener = (src: string, i: number): string | undefined => raw.find((q) => src.startsWith(q, i));
  return (src: string): string => {
    let out = '';
    let i = 0;
    const skipTo = (stop: number, keepQuotes: boolean): void => {
      const body = src.slice(i, stop);
      out += keepQuotes && body.length >= 2 ? `"${spaces(body.slice(1, -1))}"` : spaces(body);
      i = stop;
    };
    while (i < src.length) {
      const here = src[i] ?? '';
      const pair = block.find(([a]) => src.startsWith(a, i));
      const atWord = !hashWord || i === 0 || /\s/.test(src[i - 1] ?? '');
      const q = opener(src, i);
      const doc = heredoc && src.startsWith('<<', i) ? src.slice(i).match(/^<<-?\s*['"]?([A-Za-z_]\w*)['"]?[^\n]*\n/) : null;
      if (pair) { const e = src.indexOf(pair[1], i + pair[0].length); skipTo(e === -1 ? src.length : e + pair[1].length, false); }
      else if (line.some((c) => src.startsWith(c, i)) && atWord) { const e = src.indexOf('\n', i); skipTo(e === -1 ? src.length : e, false); }
      else if (q) { const e = src.indexOf(q, i + q.length); skipTo(e === -1 ? src.length : e + q.length, true); }
      else if (doc) {
        const end = src.slice(i).search(new RegExp(`\\n[ \\t]*${doc[1] ?? ''}[ \\t]*(?:\\n|$)`));
        out += src.slice(i, i + doc[0].length); i += doc[0].length;
        // the closing line may be the text's last, with no newline after it: -1 looped until the heap was gone (KWB-700)
        const closed = end === -1 ? -1 : src.indexOf('\n', i + end - doc[0].length + 1);
        skipTo(closed === -1 ? src.length : closed, false);
      } else if (quotes.includes(here)) {
        let j = i + 1;
        while (j < src.length && src[j] !== here && (src[j] !== '\n' || heredoc)) j += src[j] === '\\' ? 2 : 1;
        skipTo(Math.min(j + 1, src.length), true);
      } else { out += here; i += 1; }
    }
    return out;
  };
}

const SLASHES: BlankerOptions = { line: ['//'], block: [['/*', '*/']] };
const lineStart = (words: string): RegExp => new RegExp(`^[ \\t]*(?:${words})\\b.*$`, 'gm');

// A Java/C#/Dart method or constructor head, matched on blanked code: modifiers, one type token (generics with one level of
// nesting, arrays), the name, the parameters, an optional throws list, the brace. Every separator before the name is [ \t], so a
// match stays on its line and no two parts take the same whitespace: the old pattern's `(?:...|\s)+` before `[\w<>[\],\s]+\s`
// split each blank run (a comment blanked to spaces) about n³ ways, 24 ms on a 60-line file, and read `for`, `while` and `if`
// across lines as method names (KWB-next of 2026-11-24, collider WB-9). Control keywords are never the name, nor the type.
const JAVA_MODIFIER = 'public|private|protected|internal|static|final|async|override|virtual|abstract|synchronized|sealed|extern|unsafe|partial|new';
const JAVA_KEYWORD = 'if|for|foreach|while|switch|catch|using|lock|fixed|return|new|else|throw|do|try|await|yield|case|goto|synchronized';
const JAVA_GENERIC = '<[^<>;{}()\\n]*(?:<[^<>;{}()\\n]*>[^<>;{}()\\n]*)*>';
const JAVA_DEFINE = new RegExp(
  `^[ \\t]*(?:(?:${JAVA_MODIFIER})[ \\t]+)*(?!(?:${JAVA_KEYWORD})\\b)[\\w.?]+(?:${JAVA_GENERIC})?(?:\\[\\])*[ \\t]+`
  + `(?!(?:${JAVA_KEYWORD})\\b)([A-Za-z_]\\w*)[ \\t]*\\([^;{}]*\\)\\s*(?:throws\\s+[\\w.]+(?:\\s*,\\s*[\\w.]+)*\\s*)?\\{`,
  'gm',
);

export const LANGUAGES: readonly Language[] = [
  { name: 'c', exts: ['.c', '.cc', '.cpp', '.cxx', '.h', '.hh', '.hpp', '.mm'], blank: blankCode, notCode: /^[ \t]*(?:#(?:.*\\\n)*.*|using\b.*)$/gm, minTokens: 60,
    define: /^(?:[A-Za-z_][\w:<>,*& ]*[\s*&])?([A-Za-z_]\w*)\s*\([^;{}]*\)\s*(?:const\s*)?(?:noexcept\s*)?\{/gm },
  { name: 'js', exts: [...EXTS_OF.js, ...EXTS_OF.ts], blank: blankCode, structure: (src) => blankCode(src, false, true), lines: true, notCode: /^[ \t]*import\b[^;]*;?$/gm, minTokens: 60,
    define: /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\*?\s+([A-Za-z_$][\w$]*)|(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>|class\s+([A-Za-z_$][\w$]*))/gm },
  { name: 'python', exts: [...EXTS_OF.python, '.pyi'], blank: blanker({ line: ['#'], raw: ['"""', "'''"] }), lines: true, braces: false, notCode: /^[ \t]*(?:from\s+\S+\s+)?import\b.*$/gm, minTokens: 45,
    define: /^(?:async\s+)?(?:def|class)\s+([A-Za-z_]\w*)/gm },
  { name: 'shell', exts: [...EXTS_OF.shell, '.zsh', '.ksh'], blank: blanker({ line: ['#'], hashWord: true, heredoc: true }), lines: true, commands: true, minTokens: 30,
    token: /"\s*"|'\s*'|[^\s;|&()<>{}]+|[;|&()<>{}]/g, notCode: /^[ \t]*(?:\.|source|set|shopt|trap|cd)\s.*$/gm, define: /^(?:function\s+)?([A-Za-z_][\w-]*)\s*(?:\(\s*\))?\s*\{/gm },
  { name: 'go', exts: EXTS_OF.go, blank: blanker({ ...SLASHES, raw: ['`'] }), lines: true, notCode: /^(?:package\b.*|import\s*\([^)]*\)|import\b.*)$/gm, minTokens: 50, define: /^func\s+([A-Za-z_]\w*)/gm },
  { name: 'rust', exts: EXTS_OF.rust, blank: blankRust, withoutTests, ownDefinitions, methodRows: true, notCode: lineStart('use|mod|extern|pub use'), minTokens: 60,
    define: /^[ \t]*(?:pub(?:\([^)]*\))?\s+)?(?:default\s+)?(?:const\s+)?(?:async\s+)?(?:unsafe\s+)?(?:extern\s+"[^"]*"\s+)?fn\s+([A-Za-z_]\w*)/gm },
  { name: 'java', exts: [...EXTS_OF.java, ...EXTS_OF.csharp, '.scala', '.dart'], blank: blanker(SLASHES), notCode: lineStart('import|package|using|namespace'), minTokens: 60,
    define: JAVA_DEFINE },
  { name: 'kotlin', exts: [...EXTS_OF.kotlin, '.kts', ...EXTS_OF.swift], blank: blanker({ ...SLASHES, raw: ['"""'] }), lines: true, notCode: lineStart('import|package'), minTokens: 50,
    define: /^(?:(?:public|private|internal)\s+)?(?:fun|func)\s+([A-Za-z_]\w*)/gm },
  { name: 'ruby', exts: ['.rb', '.rake'], blank: blanker({ line: ['#'], block: [['=begin', '=end']] }), lines: true, notCode: lineStart('require|require_relative|include'), minTokens: 45, define: /^\s*def\s+(?:self\.)?([A-Za-z_]\w*[?!]?)/gm },
  { name: 'php', exts: ['.php'], blank: blanker({ line: ['//', '#'], block: [['/*', '*/']] }), notCode: lineStart('use|namespace|require|include'), minTokens: 60, define: /^\s*(?:public\s+|private\s+|protected\s+|static\s+)*function\s+([A-Za-z_]\w*)/gm },
  { name: 'lua', exts: ['.lua'], blank: blanker({ line: ['--'], block: [['--[[', ']]']] }), lines: true, notCode: /^$^/gm, minTokens: 45, define: /^(?:local\s+)?function\s+([A-Za-z_][\w.:]*)/gm },
];

const BY_EXT: ReadonlyMap<string, Language> = new Map(LANGUAGES.flatMap((l) => l.exts.map((e): [string, Language] => [e, l])));
export const languageOf = (ext: string): Language | null => BY_EXT.get(ext) ?? null;
export const languageNamed = (name: string): Language | null => LANGUAGES.find((l) => l.name === name) ?? null;
export const ALL_CODE: ReadonlySet<string> = new Set(BY_EXT.keys());
