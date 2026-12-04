// KWB-411: a hook imports only lib/, never another hook. stage-guard imported git-guard and cpu-gate and app-proof imported look-gate,
// so a project holding the imported hook back (house-052's 0.5.x update) got hooks that crashed as they loaded. What two hooks share
// is a lib (lib/house.mts, lib/landings.mts).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { PACKS_DIR } from '../../../lib/packs.mts';

const IMPORT = /^import\s[^;]*?from\s+'(\.\/[^']+)';/gm;

/** Each `hook -> what it imports` where a hook (a .mts directly in a pack's hooks/) imports another file directly in hooks/. */
function hookToHook(packsDir: string): string[] {
  const out: string[] = [];
  for (const pack of readdirSync(packsDir)) {
    const hooks = join(packsDir, pack, 'hooks');
    if (!existsSync(hooks)) continue;
    for (const file of readdirSync(hooks).filter((f) => f.endsWith('.mts') && !f.endsWith('.d.mts'))) {
      for (const m of readFileSync(join(hooks, file), 'utf8').matchAll(IMPORT)) {
        const spec = m[1] ?? '';
        // a sibling file of hooks/ is a hook; a folder of a hook's own parts (resident/) and lib/ are not
        if (/^\.\/[^/]+\.m[jt]s$/.test(spec)) out.push(`${pack}/hooks/${file} -> ${spec}`);
      }
    }
  }
  return out;
}

test('no hook of any pack imports another hook: what two hooks share is a lib (KWB-411)', () => {
  assert.deepEqual(hookToHook(PACKS_DIR), []);
});

test('a planted hook that imports a sibling hook is named, and one that imports lib/ is not', () => {
  const dir = scratchDir('hook-imports-');
  put(join(dir, 'p/hooks/guard.mts'), "export const hook = () => 0;\n");
  put(join(dir, 'p/hooks/lib/law.mts'), "export const law = 1;\n");
  put(join(dir, 'p/hooks/good.mts'), "import { law } from './lib/law.mts';\nexport const hook = () => law;\n");
  put(join(dir, 'p/hooks/bad.mts'), "import { hook as other } from './guard.mts';\nexport const hook = other;\n");
  put(join(dir, 'p/hooks/daemon.mts'), "import { run } from './daemon/event.mts';\nexport const hook = run;\n");   // its own parts folder
  assert.deepEqual(hookToHook(dir), ['p/hooks/bad.mts -> ./guard.mts']);
});
