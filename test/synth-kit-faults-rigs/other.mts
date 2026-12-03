// Rigs for the other slice's corpus cases: a tool or library run on a planted project, its answer as text for the `call` kind.
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coverage } from '../../lib/coverage.mts';
import { put } from '../../packs/base/hooks/lib/files.mts';
import { toJson } from '../../packs/base/hooks/lib/json.mts';
import { report, sweep } from '../../packs/reverse-engineering/tools/lib/names-report.mts';
import { git } from '../fixtures/installs.mts';

const HIGH_BIT = 0x80;
const MIB = 1024 * 1024;

/** An image holding `plain` as stored and `masked` with every byte's high bit set: the names sweep's report of it. */
export function namesReport(plain: readonly string[], masked: readonly string[]): string {
  const pad = Buffer.alloc(16, 0x20);
  const parts = [...plain.map((n) => Buffer.from(n, 'latin1')), ...masked.map((n) => Buffer.from([...Buffer.from(n, 'latin1')].map((b) => b | HIGH_BIT)))];
  const image = Buffer.concat(parts.flatMap((p) => [pad, p]));
  const names = [...plain, ...masked].map((name) => ({ group: 'name', name }));
  return report('probe', sweep(image, names));
}

/** Whether doctor's coverage reads a rule as dead, waiting or live in `dir`. */
export async function coverageOf(dir: string, rule: string): Promise<string> {
  const r = await coverage(dir);
  return r.deadRules.includes(rule) ? 'dead' : r.waitingRules.includes(rule) ? 'waiting' : r.liveRules.includes(rule) ? 'live' : 'none';
}

const node = (dir: string, args: readonly string[]): { code: number | null; out: string } => {
  const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
  return { code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
};

/** look-gate's `--key` for a look, before and after a new code file is written and not yet committed: "same" or "differs". */
export function lookKeyAfterNewFile(dir: string, look: string, file: string): string {
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'base');
  const key = (): string => node(dir, [join(dir, '.claude/hooks/look-gate.mjs'), '--key', look]).out.trim();
  const before = key();
  put(join(dir, file), 'int drawn();\n');
  return key() === before ? 'same' : 'differs';
}

/** bank-coverage run on a bank of more than 8 MiB (one control, programs padded with long names): what it said. */
export function bankCoverageOfLargeBank(dir: string): string {
  const name = 'p'.repeat(1024);
  const programs = Array.from({ length: 9 * 1024 }, (_, i) => ({ name: `${name}${i}`, values: { cutoff: i % 128 } }));
  const bank = join(dir, 'build/bank.json');
  put(bank, toJson({ controls: [{ id: 'cutoff' }], programs }));
  const size = readFileSync(bank).length;
  const r = node(dir, [join(dir, '.claude/tools/bank-coverage.mjs'), bank]);
  return `size ${(size / MIB).toFixed(1)} MiB, exit ${r.code}\n${r.out}`;
}

/** The command the installed rule `refusals-are-judged` names for listing refusals, run from a worktree that has its own
 *  package.json and no node_modules, with the kit installed only in the main checkout (a stand-in bin that prints `kit ran`). */
export function documentedCommandFromWorktree(dir: string): string {
  const rule = readFileSync(join(dir, '.claude/rules/refusals-are-judged.md'), 'utf8');
  const kit = /`([^`]*?)\s+logs\s+(?:mark|refusals)\b[^`]*`/.exec(rule)?.[1];
  if (!kit) return 'the rule names no kit logs command';
  const command = `${kit} logs refusals --open`;
  const pkg = join(dir, 'node_modules/@thedecipherist/claude-packs');
  // the stand-in is the kit the lock names: the launcher refuses another version (KWB-383)
  const locked = (JSON.parse(readFileSync(join(dir, '.claude/claude-packs.lock.json'), 'utf8')) as { kit?: string }).kit ?? '0.0.0';
  put(join(pkg, 'package.json'), `{ "name": "@thedecipherist/claude-packs", "version": "${locked}", "bin": { "claude-packs": "bin.mjs" } }\n`);
  put(join(pkg, 'bin.mjs'), "#!/usr/bin/env node\nconsole.log('kit ran');\n");
  spawnSync('chmod', ['+x', join(pkg, 'bin.mjs')]);
  put(join(dir, 'node_modules/.bin/claude-packs'), "#!/bin/sh\nexec node \"$(dirname \"$0\")/../@thedecipherist/claude-packs/bin.mjs\" \"$@\"\n");
  spawnSync('chmod', ['+x', join(dir, 'node_modules/.bin/claude-packs')]);
  const wt = join(dir, '.claude/worktrees/w1');
  put(join(wt, 'package.json'), '{ "name": "project", "private": true }\n');
  for (const part of ['tools', 'hooks']) cpSync(join(dir, '.claude', part), join(wt, '.claude', part), { recursive: true });   // a worktree holds the tracked .claude/
  // npm's global prefix and cache are empty folders here, so no copy of the kit installed on this machine answers for the project's own
  const npm = { npm_config_yes: 'false', npm_config_prefix: join(dir, 'build/npm-global'), npm_config_cache: join(dir, 'build/npm-cache'), npm_config_offline: 'true' };
  const r = spawnSync('sh', ['-c', `${command} < /dev/null`], { cwd: wt, encoding: 'utf8', timeout: 60_000, env: { ...process.env, ...npm } });
  return `${command}\nexit ${r.status}\n${r.stdout ?? ''}${r.stderr ?? ''}`;
}
