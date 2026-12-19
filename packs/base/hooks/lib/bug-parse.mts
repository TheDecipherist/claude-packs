// bug-parse: the entries of a bug log, read the way the house writes them (KWB-448, KWB-449). Three forms, since the logs of ~150
// projects were never one format: a table row (`| KF-1611 | date | what | where |`), a list item (`- B-2105 (date, who) ...`,
// `- **B-3140 title** [gap] ...`) and a heading with a body (`## KF-1 title`). A paragraph with no id (a log kept as prose) has no
// entry: it cannot be cited, so it is left out and counted by the caller as a skipped file.
//   parseLog(text, project, kind) -> BugEntry[]   (symptom, cause, names, what caught it, its explicit Prevention, tokens)
import { namesOf, tokensOf } from './bug-text.mts';

/** The shape of a cached entry and of its tokens: raised whenever the parser or the tokenizer changes, so a cache of an older reading is read again. */
export const FORMAT = 2;

/** One bug, fix or lesson of a log. `caught` is the text where its fix is told (not searched on); `prevention` is the explicit
 *  `Prevention:` value, or ''; `toks` are the tokens of its symptom, cause and names, the names twice. */
export interface BugEntry {
  id: string; project: string; file: string; line: number; kind: 'bug' | 'workflow'; status: 'open' | 'closed';
  symptom: string; cause: string; names: string[]; caught: string; prevention: string; toks: string;
}

const ID = /^[A-Z][A-Za-z]{0,10}-\d{1,5}[a-z]?$/;
const MARK = /\[(?:closed|fixed)\b|\*\*Fixed\*\*/i;
const OPEN = /\[(?:open|gap|deferred)\b|\*\*Open\b|\[deferred|\[gap/i;
const clean = (s: string): string => s.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();

/** The balanced `[...]` or `(...)` starting at `at` (its open mark), or ''. */
function balanced(text: string, at: number): string {
  const open = text[at] ?? '';
  const close = open === '[' ? ']' : ')';
  let depth = 0;
  for (let i = at; i < text.length; i += 1) {
    if (text[i] === open) depth += 1;
    else if (text[i] === close && (depth -= 1) === 0) return text.slice(at, i + 1);
  }
  return text.slice(at, at + 600);
}

/** The text of an entry split into what caught it and what is left to read: the `[closed ...]` segment, or the `(...)` after `**Fixed**`. */
function splitCaught(text: string): { caught: string; rest: string; closed: boolean } {
  const m = MARK.exec(text);
  if (!m) return { caught: '', rest: text, closed: false };
  const bracket = m[0].startsWith('[');
  const at = bracket ? m.index : text.indexOf('(', m.index + m[0].length);
  const near = bracket || (at >= 0 && at - (m.index + m[0].length) <= 2);
  const caught = near ? balanced(text, at) : '';
  const rest = near ? text.slice(0, m.index) + text.slice(at + caught.length) : text.replace(m[0], '');
  return { caught, rest, closed: true };
}

const PREVENTION = /\bprevention:\s*((?:kit|project|none|open)\b[^|\n]*)/i;

/** One entry from the id and the text that follows it. */
function entryOf(id: string, body: string, where: { project: string; file: string; line: number; kind: BugEntry['kind']; heading: boolean }): BugEntry {
  const { caught, rest, closed } = splitCaught(body);
  const status: BugEntry['status'] = closed ? 'closed' : OPEN.test(body) ? 'open' : where.heading ? 'closed' : 'open';
  const noMeta = clean(rest.replace(/^\s*\([^)]*\)/, ' ').replace(/\[(?:open|gap|deferred)[^\]]*\]/gi, ' '));
  const cause = /\bcause\b[:\s]+([^]*?)(?=\s(?:fix|what catches|what now catches)\b[:\s]|$)/i.exec(noMeta)?.[1]?.slice(0, 400) ?? '';
  const symptom = noMeta.split(/\b(?:cause|fix)\s*:/i)[0]?.slice(0, 600) ?? '';
  const names = namesOf(body);
  const prevention = PREVENTION.exec(body)?.[1]?.trim().replace(/[.\s]+$/, '') ?? '';
  const toks = [...tokensOf(`${symptom} ${cause}`), ...names.flatMap((n) => tokensOf(n)), ...names.flatMap((n) => tokensOf(n))].join(' ');
  return { id, project: where.project, file: where.file, line: where.line, kind: where.kind, status, symptom, cause: clean(cause), names, caught: clean(caught), prevention, toks };
}

/** Every entry of one log's text, the later one of a repeated id kept when it is closed and the first was not. */
export function parseLog(text: string, project: string, file: string, kind: BugEntry['kind']): BugEntry[] {
  const lines = text.split('\n');
  const out = new Map<string, BugEntry>();
  const keep = (e: BugEntry): void => { const had = out.get(e.id); if (!had || (had.status === 'open' && e.status === 'closed')) out.set(e.id, e); };
  let section = '';
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const where = { project, file, line: i + 1, kind };
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const head = /^\**([A-Z][A-Za-z]{0,10}-\d{1,5}[a-z]?)\b[:\s]*(.*)$/.exec(h[2] ?? '');
      if (head && h[1] !== '#') {
        let body = `${head[2] ?? ''}`;
        let j = i + 1;
        while (j < lines.length && !/^#{1,4}\s/.test(lines[j] ?? '')) { body += ` ${lines[j] ?? ''}`; j += 1; }
        keep(entryOf(head[1] ?? '', body, { ...where, heading: /fixed|closed/i.test(section) }));
        i = j - 1;
      } else section = h[2] ?? '';
      continue;
    }
    if (line.startsWith('|')) {
      const raw = line.split('|').slice(1, -1).map((c) => c.trim());
      const id = clean(raw[0] ?? '');
      if (ID.test(id)) keep(entryOf(id, raw.slice(1).join(' | '), { ...where, heading: /fixed|closed/i.test(section) }));
      continue;
    }
    // a dated bullet with no id (`- [2026-09-09 18:00] **what happened** -> *what fixed it*`): the stamp is its id, the arrow's right side its fix
    const dated = /^-\s+\[(\d{4}-\d\d-\d\d[^\]]*)\]\s*(.*)$/.exec(line);
    if (dated) {
      const [what = '', fix = ''] = (dated[2] ?? '').split(/\s->\s/);
      keep(entryOf(dated[1] ?? '', fix ? `${what} [closed: ${fix.replace(/[[\]]/g, '')}]` : what, { ...where, heading: false }));
      continue;
    }
    const item = /^[-*]\s+\**\(?([A-Z][A-Za-z]{0,10}-\d{1,5}[a-z]?)\b\)?\**[:\s]*(.*)$/.exec(line);
    if (item) {
      let body = item[2] ?? '';
      while (/^\s{2,}\S/.test(lines[i + 1] ?? '')) { i += 1; body += ` ${lines[i] ?? ''}`; }
      keep(entryOf(item[1] ?? '', body, { ...where, heading: /fixed|closed/i.test(section) }));
    }
  }
  return [...out.values()];
}
