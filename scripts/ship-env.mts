// What `npm run ship` reads from the machine's ~/.env, by name and only into the environment of the commands it runs (KWB-455):
// the GitHub token (as GH_TOKEN, which the release's git and gh calls use) and the npm token (named by an npmrc line that reads
// the variable, in a temporary userconfig). No value is written to a file, a log or a message.
import { mkdtempSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { put, readText } from '../packs/base/hooks/lib/files.mts';
import type { Env } from '../packs/base/hooks/lib/types.d.mts';

/** The variables an env file sets: KEY=value lines, an optional `export`, quotes taken off; comments and blanks skipped. */
export function parseEnvFile(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
    if (!m || m[1] === undefined) continue;
    out[m[1]] = (m[2] ?? '').trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}

/** The npmrc line that authenticates npm with a variable, by name: npm reads the value from the environment when it runs. */
export const npmrcLine = (variable: string): string => `//registry.npmjs.org/:_authToken=\${${variable}}\n`;

export interface ShipNames { github: string; npm: string }
/** Where the tokens are named: the kit's own defaults, overridden by KIT_GITHUB_TOKEN_VAR and KIT_NPM_TOKEN_VAR. */
export const namesIn = (env: Env): ShipNames => ({ github: env.KIT_GITHUB_TOKEN_VAR ?? 'PERSONAL_GITHUB_TOKEN', npm: env.KIT_NPM_TOKEN_VAR ?? 'THEDECIPHERIST_NPM_TOKEN' });

/** The environment for the release's commands and a function that removes what was made for it; `missing` names the variables not found. */
export function shipEnv(base: Env, envFile = join(homedir(), '.env')): { env: Env; missing: string[]; done: () => void } {
  const file = parseEnvFile(readText(envFile) ?? '');
  const names = namesIn(base);
  const pick = (name: string): string | undefined => base[name] || file[name] || undefined;
  const github = base.GH_TOKEN || pick(names.github);
  const npm = pick(names.npm);
  const missing = [...(github ? [] : [names.github]), ...(npm ? [] : [names.npm])];
  const dir = mkdtempSync(join(tmpdir(), 'ship-npm-'));
  const userconfig = join(dir, 'npmrc');
  put(userconfig, npmrcLine(names.npm));
  const env: Env = { ...base, ...(github ? { GH_TOKEN: github } : {}), ...(npm ? { [names.npm]: npm } : {}), NPM_CONFIG_USERCONFIG: userconfig };
  return { env, missing, done: () => rmSync(dir, { recursive: true, force: true }) };
}

/** Every token the env file holds, for the projects whose remotes belong to another account: by name, handed to one git call at a time. */
export function tokensIn(base: Env, envFile = join(homedir(), '.env')): Env {
  const file = parseEnvFile(readText(envFile) ?? '');
  return Object.fromEntries(Object.entries({ ...file, ...base }).filter(([k, v]) => /_TOKEN$/.test(k) && typeof v === 'string' && v !== ''));
}
