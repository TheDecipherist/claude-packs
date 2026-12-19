// The kit repo's own install (`.claude/`, its dogfooding copy of the packs) and which tests read it (KWB-465). Every update rewrites
// it, and a test that merely names `.claude/hooks/hooks.json` installs into a temp folder and never opens the repo's copy, so a
// refresh of it must not reach those tests by name. The kit's own files that no pack holds (kit-lock.mjs) are ordinary files.
import type { Graph } from './test-changed-graph.mts';

const GENERATED: ReadonlySet<string> = new Set(['.claude/claude-packs.lock.json', '.claude/settings.json', '.claude/layout.json', '.claude/hooks/hooks.json', '.claude/settings.local.json']);
const SOURCE = /\.m?js$/;

/** A file of the repo's own install: a generated one, or a copy of a file a pack holds (a hook's emitted .mjs, a rule, a skill ...). */
export function isOwnInstall(changed: string, g: Pick<Graph, 'files'>): boolean {
  if (!changed.startsWith('.claude/') || changed.startsWith('.claude/worktrees/') || changed.startsWith('.claude/logs/') || changed.startsWith('.claude/state/')) return false;
  if (GENERATED.has(changed)) return true;
  const inPack = changed.slice('.claude/'.length);
  const sources = new Set(g.files);
  return g.files.some((f) => /^packs\/[\w-]+\//.test(f) && (() => {
    const rest = f.replace(/^packs\/[\w-]+\//, '');
    return rest === inPack || rest.replace(/\.mts$/, '.mjs') === inPack.replace(SOURCE, '.mjs');
  })()) || sources.has(`packs/base/${inPack}`);
}

/** A test that opens the repo's own install: a path from the kit's root (`join(KIT, '.claude/...')`), or a walk of the root's `.claude`. */
export function readsOwnInstall(text: string): boolean {
  return /join\(\s*(?:KIT|KIT_ROOT|REPO|REPO_ROOT)\s*,\s*['"`]\.claude\b/.test(text) || (/join\(\s*KIT\s*,\s*d\s*\)/.test(text) && /['"]\.claude['"]/.test(text));
}
