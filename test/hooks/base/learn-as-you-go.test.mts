// learn-as-you-go (KWB-448): a new entry in a bug log that repeats an earlier one is told, with the earlier entry's prevention and what
// it means for the project's installed kit. The hook's contract, then the rows its selftest plants (a repeat, a non-repeat, a stale kit).
import { bash, fixture } from '../../fixtures/installs.mts';
import { holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'learn-as-you-go.mjs',
  dir: () => fixture('base'),
  same: (project) => ({ payload: { hook_event_name: 'PostToolUse', ...bash('echo more >> workflow-bugs.md', project) }, status: 0 }),
});
