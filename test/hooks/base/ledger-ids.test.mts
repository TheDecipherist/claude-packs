// ledger-ids: a commit or a merge that leaves one ledger ID on two rows is refused. The hook's contract.
import { join } from 'node:path';
import { put } from '../../../packs/base/hooks/lib/files.mts';
import { bash, git } from '../../fixtures/installs.mts';
import { fixture, holdsTheContract } from '../hook-rig.mts';

holdsTheContract({
  hook: 'ledger-ids.mjs',
  dir: () => fixture('base'),
  same: (project) => {
    git(project, 'init', '-q');
    put(join(project, 'bugs.md'), '# Bugs\n\n- **B-1 a bug** [gap]\n');
    git(project, 'add', 'bugs.md');
    git(project, 'commit', '-q', '-m', 'a ledger');
    put(join(project, 'bugs.md'), '# Bugs\n\n- **B-1 a bug** [gap]\n- **B-1 the same bug** [gap]\n');
    git(project, 'add', 'bugs.md');
    return { payload: bash('git commit -m "a copy"', project), status: 2 };
  },
});
