#!/usr/bin/env node
// publish-guard (KWB-527): nothing is published from a checkout of claude-packs while its README would not show on npm. The registry
// keeps at most 64 KB of a README and npmjs.com shows none past it: 2.1.4 to 2.1.7 went out with a 115 to 125 KB README and the
// package page said "This package does not have a README". On a Bash call that publishes (`npm publish`, `npm run release`,
// `npm run ship`, or the release and ship scripts run by node) inside a checkout of this repo, it runs scripts/readme-npm.mts on that
// checkout and refuses the call while it finds anything. The release's verify step runs the same check (scripts/release-steps.mts);
// this hook holds the routes around it. This hook is the claude-packs repo's own (its committed .claude/settings.json), not a pack's.
//   node .claude/hooks/publish-guard.mjs --selftest
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, normalize, resolve } from 'node:path';
import type * as Files from '../../packs/base/hooks/lib/files.mts';
import type * as GitRun from '../../packs/base/hooks/lib/git-run.mts';
import type * as Json from '../../packs/base/hooks/lib/json.mts';
import type * as HookLog from '../../packs/base/hooks/lib/hook-log.mts';
import type * as Selftest from '../../packs/base/hooks/lib/selftest.mts';
import type * as ShellLex from '../../packs/base/hooks/lib/shell-lex.mts';
import type { HookEvent } from '../../packs/base/hooks/lib/types.d.mts';
const installed = <T,>(name: string): Promise<T> => import(new URL(`./lib/${name}.mjs`, import.meta.url).href);
const [{ scratchDir }, { gitRun }, { parseJson }, { projectRoot, runAsHook }, { verdicts }, { blankQuotes, dropHeredocs }] = await Promise.all([
  installed<typeof Files>('files'), installed<typeof GitRun>('git-run'), installed<typeof Json>('json'), installed<typeof HookLog>('hook-log'),
  installed<typeof Selftest>('selftest'), installed<typeof ShellLex>('shell-lex'),
]);

const PUBLISHES = /^(?:npm (?:publish|run (?:release|ship))|node \S*scripts\/(?:release|ship)\.m?ts)(?:\s|$)/;

/** The folder of the first command in a shell line that publishes, following its `cd`s, or null when it publishes nothing. */
export function publishingFrom(command: string, cwd: string): string | null {
  let here = cwd;
  for (const part of blankQuotes(dropHeredocs(command)).split(/&&|\|\||;|\||\n/)) {
    const words = part.trim().split(/\s+/).filter(Boolean);
    while (words.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0] ?? '')) words.shift();
    if (words[0] === 'cd' && words[1] !== undefined) { here = normalize(resolve(here, words[1])); continue; }
    if (PUBLISHES.test(words.join(' '))) return here;
  }
  return null;
}

/** The checkout `dir` lies in, when it is claude-packs (its package.json names the kit), else null. */
function kitCheckout(dir: string): string | null {
  const top = gitRun(['rev-parse', '--show-toplevel'], { cwd: dir, env: process.env });
  const root = top.status === 0 ? top.stdout.trim() : '';
  if (root === '') return null;
  const pkg = parseJson<{ name?: string }>(spawnSync('cat', [join(root, 'package.json')], { encoding: 'utf8' }).stdout);
  return pkg?.name === '@thedecipherist/claude-packs' ? root : null;
}

/** The README check's refusal for a publishing call, or null when the call may go ahead. */
export function verdict(payload: HookEvent, fallback: string): string | null {
  const command = payload.tool_input?.command;
  if (payload.tool_name !== 'Bash' || typeof command !== 'string') return null;
  const from = publishingFrom(command, payload.cwd ?? fallback);
  const root = from === null ? null : kitCheckout(from);
  if (root === null) return null;
  const check = spawnSync(process.execPath, [join(root, 'scripts/readme-npm.mts'), '--root', root], { encoding: 'utf8' });
  return check.status === 0 ? null : `${check.stderr.trim() || check.stdout.trim() || `scripts/readme-npm.mts exited ${String(check.status)}`}`;
}

function main(text: string): number {
  const payload = parseJson<HookEvent>(text);
  if (!payload || typeof payload !== 'object') return 0;
  const why = verdict(payload, projectRoot());
  if (why === null) return 0;
  process.stderr.write(`BLOCKED by publish-guard: ${why}\nNothing is published while npm would show no README, or a broken one (KWB-527). Fix the README, run node scripts/readme-npm.mts, then publish.\n`);
  return 2;
}

function selftest(): number {
  const root = scratchDir('publish-guard-');
  gitRun(['init', '-q', root], { cwd: root, env: process.env });
  mkdirSync(join(root, 'scripts'), { recursive: true });
  writeFileSync(join(root, 'package.json'), '{ "name": "@thedecipherist/claude-packs" }\n');
  // the check itself is the kit's, run as the hook runs it: a stand-in that fails on a README holding the word "TOO-LONG"
  writeFileSync(join(root, 'scripts/readme-npm.mts'), "import { readFileSync } from 'node:fs';\nconst r = process.argv[process.argv.indexOf('--root') + 1];\n" +
    "if (readFileSync(r + '/README.md', 'utf8').includes('TOO-LONG')) { console.error('README.md is too long'); process.exit(1); }\n");
  const B = (command: string): HookEvent => ({ session_id: 'me', cwd: root, tool_name: 'Bash', tool_input: { command } });
  const cases: [string, boolean, boolean][] = [];
  const see = (label: string, ok: boolean): void => { cases.push([label, ok, true]); };
  writeFileSync(join(root, 'README.md'), 'short\n');
  see('a README that fits: npm publish passes', verdict(B('npm publish'), root) === null);
  writeFileSync(join(root, 'README.md'), 'TOO-LONG\n');
  see('a README npm would not show: npm publish refused', verdict(B('npm publish'), root) !== null);
  see('npm run ship refused', verdict(B('npm run ship -- --dry-run'), root) !== null);
  see('npm run release refused', verdict(B('npm run release -- patch'), root) !== null);
  see('the ship script by node refused', verdict(B('node scripts/ship.mts'), root) !== null);
  see('a publish after a cd into the checkout refused', verdict({ ...B(`cd ${root} && npm publish`), cwd: '/' }, '/') !== null);
  see('a test run is not a publish', verdict(B('npm run test:changed'), root) === null);
  see('a quoted word is not a publish', verdict(B("echo 'npm publish'"), root) === null);
  see('outside a checkout of the kit: not judged', verdict({ ...B('npm publish'), cwd: '/' }, '/') === null);
  return verdicts('publish-guard', cases);
}

export const hook = main;

await runAsHook(import.meta.url, 'publish-guard', main, selftest);
