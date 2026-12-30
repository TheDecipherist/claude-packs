// shape-cites: text that quotes, cites or encodes an instance and names none in logic (KWB-490: 25 refusals of the shape-law and
// brief-guard marked wrong in two nights on one project). Each form is narrow: the same words with no cue before them stay refused
// (test/unit/hooks-lib/shape-cites.test.mts holds both, and the KWB-1 "slot 2" cases).
//   blankCites(text, file)  a quoted span that follows a cue (a refusal's words, the Data List, the manual, a command's argument)
//                           and a backticked command line, blanked to the same length
//   isValueEncoding(line)   a code comment giving a register's value encoding: "1 for the first, 2 for the second", "a bit per ..."
import { extname } from 'node:path';
import { languageOf } from './languages.mts';

// What a cue says: the words after it are quoted from somewhere, not asked for
const CUE = new RegExp([
  String.raw`\brefus\w*`, String.raw`\bobject(?:ed|s)?\s+to\b`, String.raw`\b(?:flagged|blocked|rejected)\b`, String.raw`\bthe\s+(?:text|words)\b`,   // a refusal's words
  String.raw`\b(?:brief-guard|shape-law)\b`, String.raw`\b(?:another|other)\s+sense\b`,   // a description of the fault (KWB-629)
  String.raw`\bData\s+List\b`, String.raw`\bvalue\s+names?\b`, String.raw`\bmanual\b`, String.raw`\bdata\s?sheet\b`, String.raw`\[(?:MAN|SVC|SCH|DS|DATA|PUB)\]`,   // a source's words
  String.raw`\bran\b`, String.raw`\bargument\b`, String.raw`\bits\s+reading\b`,   // a command and its reading
].join('|'), 'i');
const COMMENT = /^\s*(?:\/\/|\/\*|\*|#)/;
const QUOTED = /"[^"\n]{1,200}"|`[^`\n]{1,200}`/g;
// A backticked command line: a runner first, or a flag in it
const COMMAND = /^`(?:(?:python3?|node|npx|bash|sh|git|make|cmake|\.{0,2}\/)\S*\s|[^`]*\s--?[a-z][\w-]*)/i;
const ENCODING = /\b(?:0x[0-9a-f]+|\d+)\s*(?:=|for)\s+[^,;]*[,;]\s*(?:0x[0-9a-f]+|\d+)\s*(?:=|for)\s/i;
const BITS = /\bbits?\s+(?:\d+|per)\b/i;

const blanked = (s: string): string => ' '.repeat(s.length);

/** The text with each cited span blanked, same length, so lines and columns hold. In a code file only a comment line is read. */
export function blankCites(text: string, file: string | null | undefined): string {
  const code = Boolean(languageOf(extname(file ?? '')));
  return text.split('\n').map((line) => {
    if (code && !COMMENT.test(line)) return line;
    return line.replace(QUOTED, (span, at: number) => (COMMAND.test(span) || CUE.test(line.slice(0, at)) ? blanked(span) : span));
  }).join('\n');
}

/** A comment in a code file that gives a value encoding (one value per instance, a bit per instance): the numbers are values. */
export const isValueEncoding = (line: string, file: string | null | undefined): boolean =>
  Boolean(languageOf(extname(file ?? ''))) && COMMENT.test(line) && (ENCODING.test(line) || BITS.test(line));
