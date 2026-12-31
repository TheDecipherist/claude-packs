// recordings-guard (KWB-641): a capture is not written where a clean-up takes it. The hook's contract.
import { join } from 'node:path';
import { write } from '../../fixtures/installs.mts';
import { withLayout } from '../../fixtures/installs.mts';
import { extraFixture, holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'recordings-guard.mjs',
  dir: () => {
    const dir = extraFixture('reverse-engineering', ['reverse-engineering']);
    withLayout(dir, { recordings: '~/x-captures' });
    return dir;
  },
  same: (project) => ({ payload: write(join(project, 'out/scratch/captures/a.wav')), status: 2 }),
});
