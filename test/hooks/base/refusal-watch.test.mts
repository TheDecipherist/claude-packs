// refusal-watch (KWB-607): the hook's contract; what it says is its selftest's.
import { COMMAND_CASES } from '../../worktree-cases-commands.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'refusal-watch.mjs',
  dir: () => fixture('base'),
  same: () => ({ payload: { hook_event_name: 'SessionStart', session_id: 'x' }, status: 0 }),
  worktree: COMMAND_CASES['refusal-watch.mjs'] ?? (() => { throw new Error('refusal-watch has no worktree case'); }),
});
