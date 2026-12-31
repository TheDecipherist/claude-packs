// fast-form-owed (KWB-644, KWB-645): the hook's contract.
import { fixture, holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'fast-form-owed.mjs',
  dir: () => fixture('synth-creator'),
  same: () => ({ payload: { hook_event_name: 'Stop' }, status: 0 }),
});
