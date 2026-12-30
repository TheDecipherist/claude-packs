// token-store: what really stores a git token (git-guard's token law and house law 5), judged by what the command does, never by
// a word it holds: a branch named work/gates-config is a push, not a config file (KWB-627).
//   storedToken(p, sub, tok) -> the refusal for a git call that stores a token or turns on a plain-text credential store, or null.
//                               p: the call's words, quoted text blanked; sub: git's subcommand
//   writtenToken(cmd, tok)   -> the refusal for an echo, printf, cat or tee that writes a token into git's config or a
//                               credentials file, or null
import { escapeRegExp } from './glob.mts';

export const STORED = 'The token is never stored in a remote URL or a config file. Name it on the push only.';
const PLAIN_STORE = 'credential.helper store keeps every token used after it in a plain-text file. The token is never stored: name it on the push only.';

const tokenRx = (tok: string): RegExp => new RegExp(`x-access-token|ghp_|github_pat_|${escapeRegExp(tok)}`);
const HELPER_SET = /\s(-c\s+)?credential(\.\S+)?\.helper(=|\s+)store\b/;

export function storedToken(p: string, sub: string | undefined, tok: string): string | null {
  const store = HELPER_SET.exec(p);
  if (store && (store[1] !== undefined || (sub === 'config' && !/\s--(get|get-all|unset|unset-all|list)\b/.test(p)))) return PLAIN_STORE;
  const stores = sub === 'config' || (sub === 'remote' && /\sremote(\s+-\S+)*\s+(add|set-url)\b/.test(p));
  return stores && tokenRx(tok).test(p) ? STORED : null;
}

const WRITER = /^\s*(echo|printf|cat|tee)\b/;
const HOLDS = '["\']?[^\\s"\'<>|;&]*(\\.git\\/config|\\.gitconfig|\\.git-credentials|git\\/credentials|\\.netrc)\\b';
const INTO = new RegExp(`(>>?\\s*|\\|\\s*tee\\s+(-\\S+\\s+)*|^\\s*tee\\s+(-\\S+\\s+)*)${HOLDS}`);
const HEREDOC = /<<-?\s*["']?(\w+)/;

export function writtenToken(cmd: string, tok: string): string | null {
  const lines = cmd.split(/&&|\|\||;|\n/);
  for (const [i, part] of lines.entries()) {
    if (!WRITER.test(part) || !INTO.test(part)) continue;
    const end = HEREDOC.exec(part)?.[1];
    const rest = lines.slice(i + 1);
    const body = end === undefined ? [] : rest.slice(0, rest.findIndex((l) => l.trim() === end) + 1);
    if (tokenRx(tok).test([part, ...body].join('\n'))) return STORED;
  }
  return null;
}
