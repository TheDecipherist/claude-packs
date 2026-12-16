// lsp-ready: a session start names the languages with no working language server on this machine. The hook's contract (its selftest,
// its worktree case, the emitted verdict equal to the source's).
import { join } from 'node:path';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { assert } from '../../kit-cli.mts';
import { fireAs } from '../../worktree-rig.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';
import type { Checkouts } from '../hook-rig.mts';

/** No plugin installed, whatever this machine's user has. */
const noPlugins = (): Record<string, string> => ({ CLAUDE_CONFIG_DIR: scratchDir('lsp-config-') });

function worktree({ here, wt }: Checkouts): void {
  // the Go files are in the worktree alone: a session there is told, one in the main checkout is not
  for (const n of [1, 2, 3, 4, 5]) put(join(wt, `src/m${n}.go`), 'package m\n');
  const env = noPlugins();
  const start = (cwd: string) => fireAs(here, 'lsp-ready.mjs', { hook_event_name: 'SessionStart', cwd }, env);
  assert.match(start(wt).stdout, /gopls-lsp@claude-plugins-official/);
  assert.doesNotMatch(start(here).stdout, /gopls/);
}

holdsTheContract({
  hook: 'lsp-ready.mjs',
  dir: () => fixture('base'),
  same: (project) => ({ payload: { hook_event_name: 'SessionStart', cwd: project }, env: noPlugins(), status: 0 }),
  worktree,
});
