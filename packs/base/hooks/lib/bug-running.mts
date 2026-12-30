// Whether a kit prevention a bug names actually runs in this project (KWB-611): a kit commit the install holds says the fix was
// shipped, not that it is on. A hook held back, or installed and never run, prevents nothing.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readText } from './files.mts';
import { readHookTable } from './hook-table.mts';
import { readJson } from './json.mts';
import type { Lock } from './types.d.mts';

const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/;   // a kit item's name; other words of a prevention are not judged

function hookRuns(root: string, id: string): boolean | null {
  const file = ['.mjs', '.py'].map((ext) => `${id}${ext}`).find((f) => existsSync(join(root, '.claude', 'hooks', f)));
  if (!file) return null;
  const settings = readText(join(root, '.claude', 'settings.json')) ?? '';
  return settings.includes(`.claude/hooks/${file}`) || (readHookTable(join(root, '.claude', 'hooks')) ?? []).some((r) => r.hook === id);
}

// A check, rule, skill, tool or hook library of that name is installed.
function present(root: string, id: string): boolean {
  const claude = join(root, '.claude');
  const plain = [`checks/${id}.json`, `rules/${id}.md`, `skills/${id}/SKILL.md`, `tools/${id}.mjs`, `tools/${id}.sh`, `tools/${id}.cmake`, `hooks/lib/${id}.mjs`];
  if (plain.some((rel) => existsSync(join(claude, rel)))) return true;
  const lock = readJson<Partial<Lock>>(join(claude, 'claude-packs.lock.json'));
  return Object.keys(lock?.files ?? {}).some((rel) => rel.endsWith(`skills/${id}/SKILL.md`) && existsSync(join(root, rel)));
}

// The names of every pack item of the installed kit, written in the lock at install: only those can be judged.
const itemsOf = (root: string): ReadonlySet<string> => new Set(readJson<{ items?: string[] }>(join(root, '.claude', 'claude-packs.lock.json'))?.items ?? []);

/** The ids of a `kit: <id>[, <id>] @ <commit>` prevention that do not run in the project at `root`. */
export function notRunning(prevention: string, root: string): string[] {
  const named = /^kit:\s*([^@]+)/.exec(prevention)?.[1];
  if (!named) return [];
  const items = itemsOf(root);
  return named.split(/[,+]|\band\b/).map((w) => w.trim().replace(/`/g, '')).filter((id) => ID.test(id) && items.has(id)).filter((id) => {
    const runs = hookRuns(root, id);
    return runs === null ? !present(root, id) : !runs;
  });
}
