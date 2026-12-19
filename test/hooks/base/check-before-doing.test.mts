// check-before-doing (KWB-449): a task starts with a look at past bugs: a making line, an Agent brief. The hook's contract, then the
// rows its selftest plants (a repeat, a non-repeat, a step that cites what it was shown, a kit older or newer than the fix).
import { fixture } from '../../fixtures/installs.mts';
import { holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'check-before-doing.mjs',
  dir: () => fixture('base'),
  same: (project) => ({ payload: { hook_event_name: 'PreToolUse', tool_name: 'Agent', cwd: project, tool_input: { prompt: 'unpack the XT firmware' } }, status: 0 }),
});
