// toolchain-ready: a write or a command is refused while this machine lacks Go or a language server the project needs, the install
// command passes (KWB-487). The hook's contract (its selftest, its worktree case, the emitted verdict equal to the source's), and
// the refusal from a worktree with the machine planted empty.
import { existsSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { put, scratchDir } from '../../../packs/base/hooks/lib/files.mts';
import { assert } from '../../kit-cli.mts';
import { fireAs } from '../../worktree-rig.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';
import type { Checkouts } from '../hook-rig.mts';

/** A machine with no Go, no plugin and no program, wherever the test runs, and the hook on: PATH holds node (linked alone into a
 *  folder of its own, since node's folder may hold go too) and the system folders that hold no go. */
const bare = (): Record<string, string> => {
  const home = scratchDir('tr-home-');
  const bin = scratchDir('tr-bin-');
  symlinkSync(process.execPath, join(bin, 'node'));
  const system = ['/usr/bin', '/bin'].filter((d) => !existsSync(join(d, 'go')) && !existsSync(join(d, 'gopls')));
  return { HOME: home, CLAUDE_CONFIG_DIR: join(home, '.claude'), PATH: [bin, ...system].join(':'), GOBIN: '', GOPATH: '', GOROOT: '', CLAUDE_PACKS_MACHINE: '' };
};

function worktree({ here, wt }: Checkouts): void {
  put(join(wt, 'notes.txt'), 'x\n');
  const write = (cwd: string, env: Record<string, string>) =>
    fireAs(here, 'toolchain-ready.mjs', { hook_event_name: 'PreToolUse', session_id: 't', cwd, tool_name: 'Write', tool_input: { file_path: join(cwd, 'notes.txt'), content: 'y\n' } }, env);
  const refused = write(wt, bare());
  assert.equal(refused.status, 2);
  assert.match(refused.stderr, /Go: the go toolchain/);
  assert.equal(write(wt, { ...bare(), CLAUDE_PACKS_MACHINE: 'off' }).status, 0);
}

holdsTheContract({
  hook: 'toolchain-ready.mjs',
  dir: () => fixture('base'),
  same: (project) => ({ payload: { hook_event_name: 'PreToolUse', session_id: 't', cwd: project, tool_name: 'Write', tool_input: { file_path: join(project, 'a.txt'), content: 'x\n' } }, env: bare(), status: 2 }),
  worktree,
});
