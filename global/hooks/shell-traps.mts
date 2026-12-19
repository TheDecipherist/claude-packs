#!/usr/bin/env node
// shell-traps (PreToolUse, Bash; global by design): refuses the shell traps that cost time on this Mac, with the right form.
//
// "make a skill that triggers the moment you touch bash" (the skill: shell-rules). A skill is read only
// when remembered; this hook sees every command. It refuses (exit 2):
//   - BSD flags on the GNU tools first on PATH: `date -r <seconds>`, `stat -f`, `sed -i ''` (WB-23);
//   - an in-place perl edit of a code file (apprack B-135: twice it wrote its text at the top of the file);
//   - a `for` loop over an unquoted variable while the session runs zsh (the words are not split there, WB-41);
//   - a directory change (cd, pushd) and an `rm` of a relative path or a glob in one command: Claude Code's own check cannot follow
//     the cd and stops to ask the user, who may be away (KWB-453);
//   - `;` chaining a destructive step (checkout --detach, rm -rf, kill) after another command (WB-19).
// Text inside heredoc bodies and quoted strings is ignored.
//   node shell-traps.mjs --selftest
import { basename } from 'node:path';
import { eventOf, finish, isMain, stdinText } from './lib/global-hook.mts';
import { simpleCommands } from './lib/shell-lex.mts';
import type { Env, HookEvent } from '../../packs/base/hooks/lib/types.d.mts';

export function noHeredocs(cmd: string): string {
  const out: string[] = [];
  const lines = cmd.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    out.push(line);
    const m = line.match(/<<-?\s*['"]?(\w+)['"]?/);
    if (m) { i += 1; while (i < lines.length && (lines[i] ?? '').trim() !== m[1]) i += 1; }
  }
  return out.join('\n');
}

const bodyOf = (cmd: string): string => noHeredocs(cmd).replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, "''");

/** True when the session's shell is zsh: the words of `$VAR` are not split there. */
export const zshSession = (env: Env): boolean => basename(env.SHELL ?? '').includes('zsh') && !(env.CLAUDE_CODE_SHELL ?? '').includes('bash');

const DIR_CHANGES: ReadonlySet<string> = new Set(['cd', 'pushd', 'popd']);
const WRAPPERS: ReadonlySet<string> = new Set(['sudo', 'command', 'builtin', 'exec', 'nohup', 'time']);

/** The operands of an `rm` simple command (flags left out, everything after `--` kept), or null when the words are another command. */
function rmOperands(words: readonly string[]): string[] | null {
  let i = 0;
  while (i < words.length && (/^\w+=/.test(words[i] ?? '') || WRAPPERS.has(words[i] ?? ''))) i += 1;
  if (basename(words[i] ?? '') !== 'rm') return null;
  const rest = words.slice(i + 1);
  const dashes = rest.indexOf('--');
  return rest.filter((w, k) => dashes >= 0 ? k > dashes : !w.startsWith('-'));
}

/** True for an rm operand that depends on the folder the shell is in: not an absolute path, not under `~`. */
const relativeOperand = (w: string): boolean => !w.startsWith('/') && w !== '~' && !w.startsWith('~/');

/** KWB-453: a directory change beside an `rm` of a relative path or a glob. */
function rmAfterCd(cmd: string): boolean {
  const commands = simpleCommands(cmd);
  if (!commands.some((w) => DIR_CHANGES.has(w[0] ?? ''))) return false;
  return commands.some((w) => (rmOperands(w) ?? []).some(relativeOperand));
}

/** Why the command is refused, or null when it is fine; `zsh` is whether the session runs zsh. */
export function verdict(cmd: string, zsh: boolean): string | null {
  const b = bodyOf(cmd);
  if (/(^|[\s;&|(])date\s+(-\w*\s+)*-r\s+\$?\(?[\d@$]/.test(b)) {
    return "`date -r <seconds>` is the BSD form; here date is GNU (-r means a FILE's time). Use: date -d @<seconds> '+%Y-%m-%d %H:%M %Z'";
  }
  if (/(^|[\s;&|(])stat\s+(-\w+\s+)*-f\s/.test(b)) {
    return '`stat -f` is the BSD form; here stat is GNU (-f is file-SYSTEM info). Use `stat -c %Y file`, or better Python os.stat for a measurement (WB-23).';
  }
  if (/(^|[\s;&|(])sed\s+-i\s+(''|"")(\s|$)/.test(noHeredocs(cmd))) return "`sed -i ''` is the BSD form; here sed is GNU: `sed -i 's/a/b/' file`."; // the real quotes
  if (/(^|[\s;&|(])perl\s+(-\w+\s+)*-\w*i\w*\b[^;&|]*\.(ts|tsx|js|mjs|cpp|cc|c|h|hpp|py|cmake)\b/.test(b)) {
    return 'an in-place perl edit of a code file: twice it wrote its text at the top of the file instead of in place (apprack B-135). Change code with the Edit tool; perl -pi stays for data files.';
  }
  if (rmAfterCd(cmd)) {
    return 'a directory change and an `rm` of a relative path or a glob in one command: Claude Code cannot follow the cd, so it stops to ask the user "Dangerous rm operation", and no permission rule silences it (KWB-453). Run the rm in a call of its own with an ABSOLUTE path (`rm -f /abs/dir/file`), or for a scratch folder run `node .claude/tools/clear-scratch.mjs <dir>`. `git rm` and an rm with no cd in the command are fine.';
  }
  if (zsh && /\bfor\s+\w+\s+in\s+\$\w+\s*;/.test(b)) {
    return 'this session runs zsh: `for x in $VAR` does not split words. Use `${=VAR}`, an explicit list, or a script file run with bash. Restart Claude Code to get bash 5 (WB-41).';
  }
  if (/;\s*(GUARD_OK=1\s+)?git\s+checkout\s+-q?\s*--detach|;\s*rm\s+-rf\s|;\s*kill\s/.test(b)) {
    return 'a destructive step chained with `;` runs even when the step before it failed (WB-19). Chain with `&&`, or run it as its own command after checking the first.';
  }
  return null;
}

/** The hook: the refusal text for an event (exit 2), or null to let it through. */
export function hook(event: HookEvent | null, env: Env): string | null {
  if (!event || event.tool_name !== 'Bash') return null;
  const v = verdict(String(event.tool_input?.command ?? ''), zshSession(env));
  return v ? `shell-traps: ${v}\n` : null;
}

export function selftest(): number {
  const cases: readonly (readonly [string, boolean, boolean])[] = [
    ["TZ=America/New_York date -r 1797000000 '+%F'", false, true], ["date -d @1797000000 '+%F'", false, false],
    ["stat -f '%m %N' x", false, true], ['stat -c %Y x', false, false], ["sed -i '' 's/a/b/' f", false, true],
    ["sed -i 's/a/b/' f", false, false], ['for t in $LIST; do echo $t; done', true, true],
    ['for t in $LIST; do echo $t; done', false, false], ['for t in a b; do echo $t; done', true, false],
    ['python3 x.py; GUARD_OK=1 git checkout -q --detach', false, true], ['python3 x.py && git checkout -q --detach', false, false],
    ["echo 'date -r 5 and stat -f'", false, false], ["cat <<'EOF'\nsed -i '' x\nEOF", false, false],
    ["perl -0pi -e 's|a|b|' src/readonly.ts", false, true], ["cd x && perl -pi -e 's/a/b/' lib/a.cpp", false, true],
    ["perl -pi -e 's/a/b/' docs/not-carried.md", false, false], ["perl -0pi -e 's/a/b/' build.json", false, false],
    ["perl -ne 'print' src/a.ts", false, false],
    // KWB-453: a directory change and an rm of a relative or glob operand in one command
    ['cd /a/b/runs && python3 x.py; cd /a && rm -f out/scratch/chase/one/* && ln -sfn x y', false, true],
    ['cd /a && rm -rf build', false, true], ['(cd /a && rm out/x.log)', false, true], ['pushd /a; rm -f "x y"; popd', false, true],
    ['cd /a && rm -f -- /a/out/x /a/out/y', false, false], ['rm -f out/scratch/x/*', false, false], ['cd /a && git rm -r out/x', false, false],
    ['cd /a && rm -f ~/x.log', false, false], ['cd /a && echo "rm out/x"', false, false], ['cd /a && ls out/*', false, false],
    ["cat <<'EOF'\ncd /a\nrm out/x\nEOF", false, false],
  ];
  const bad = cases.filter(([cmd, zsh, want]) => (verdict(cmd, zsh) !== null) !== want)
    .map(([cmd, zsh, want]) => `${want ? 'not refused' : 'wrongly refused'}: ${cmd.replace(/\n/g, ' / ')}${zsh ? ' (zsh)' : ''}`);
  return finish('shell-traps', bad, `OK (${cases.length} cases)`);
}

if (isMain(import.meta.url, process.argv[1])) {
  if (process.argv.includes('--selftest')) process.exit(selftest());
  const said = hook(eventOf(stdinText()), process.env);
  if (said) process.stderr.write(said);
  process.exit(said ? 2 : 0);
}
