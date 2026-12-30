#!/usr/bin/env node
// handover: what a plug-in project proves before the user is told to open a build (KWB-624). layout.json "handover":
//   { "app": "<bundle>", "stamp": "<file holding the build's commit>", "required": ["env:NAME", "file:path"],
//     "settings": "<the user's settings file or folder>", "play": ["<command>", "<arg>"] }
//   node .claude/tools/handover.mjs
// It checks: the build's stamp names HEAD, every required input is set, `codesign --verify` passes (macOS), and `play`, given a copy
// of the user's settings in HANDOVER_SETTINGS, starts the app and plays a key (exit 0). The report, .claude/state/handover.json, is
// what handover-gate reads. 0 all hold, 1 a finding, 2 not configured.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { ensureDir, readText } from '../hooks/lib/files.mts';
import { gitRun } from '../hooks/lib/git-run.mts';
import { isMain } from '../hooks/lib/hook-log.mts';
import { readJson, writeJson } from '../hooks/lib/json.mts';
import type { Env } from '../hooks/lib/types.d.mts';

export interface Handover { app?: string; stamp?: string; required?: string[]; settings?: string; play?: string[] }
export const REPORT = join('.claude', 'state', 'handover.json');
export interface HandoverReport { head: string; ok: boolean; findings: string[]; at: string }

export const headOf = (root: string): string => gitRun(['rev-parse', 'HEAD'], { cwd: root, env: process.env, timeoutMs: 10_000 }).stdout.trim();

const expand = (root: string, path: string): string => resolve(root, path.replace(/^~(?=\/)/, homedir()));

function missing(root: string, required: readonly string[], env: Env): string[] {
  return required.filter((r) => (r.startsWith('env:') ? !env[r.slice(4)] : !existsSync(expand(root, r.replace(/^file:/, '')))))
    .map((r) => `required input not set: ${r}`);
}

function stampFinding(root: string, stamp: string | undefined, head: string): string[] {
  if (!stamp) return ['layout.json handover.stamp is not set: nothing says which commit the build holds'];
  const said = readText(expand(root, stamp));
  if (said === null) return [`the build stamp ${stamp} is not there: build first`];
  const sha = said.match(/\b[0-9a-f]{7,40}\b/)?.[0];
  return sha && head.startsWith(sha) ? [] : [`the build is stamped ${sha ?? 'with no commit'}, HEAD is ${head.slice(0, 10)}: build again`];
}

function played(root: string, config: Handover, env: Env): string[] {
  if (!config.play?.length) return ['layout.json handover.play is not set: nothing starts the app and plays a key'];
  const copy = mkdtempSync(join(tmpdir(), 'handover-'));
  try {
    const own = config.settings ? expand(root, config.settings) : null;
    const settings = own && existsSync(own) ? join(copy, basename(own)) : copy;
    if (own && existsSync(own)) cpSync(own, settings, { recursive: true });
    const [program = '', ...args] = config.play;
    const r = spawnSync(program, args, { cwd: root, env: { ...env, HANDOVER_SETTINGS: settings }, encoding: 'utf8', timeout: 300_000 });
    return r.status === 0 ? [] : [`the app did not start and play a key: ${config.play.join(' ')} exit ${r.status ?? 'none'} ${`${r.stdout}${r.stderr}`.trim().slice(-400)}`];
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

export function handover(root: string, env: Env, log: (line: string) => void, platform: string = process.platform): number {
  const config = readJson<{ handover?: Handover }>(join(root, '.claude', 'layout.json'))?.handover;
  if (!config) { log('handover: layout.json has no "handover" (app, stamp, required, settings, play): set it, then run this again'); return 2; }
  const head = headOf(root);
  const findings = [...stampFinding(root, config.stamp, head), ...missing(root, config.required ?? [], env)];
  if (platform === 'darwin') {
    const signed = config.app ? spawnSync('codesign', ['--verify', '--deep', '--strict', expand(root, config.app)], { encoding: 'utf8' }) : null;
    if (signed === null) findings.push('layout.json handover.app is not set: no signature to verify');
    else if (signed.status !== 0) findings.push(`codesign --verify fails: ${signed.stderr.trim()}`);
  }
  if (!findings.length) findings.push(...played(root, config, env));
  ensureDir(join(root, '.claude', 'state'));
  writeJson(join(root, REPORT), { head, ok: findings.length === 0, findings, at: new Date().toISOString() } satisfies HandoverReport);
  for (const f of findings) log(`RED ${f}`);
  log(findings.length ? `handover: ${findings.length} finding(s); do not hand this build over` : `handover: OK at ${head.slice(0, 10)}`);
  return findings.length ? 1 : 0;
}

if (isMain(import.meta.url)) process.exit(handover(process.env['CLAUDE_PROJECT_DIR'] ?? process.cwd(), process.env, (line) => console.log(line)));
