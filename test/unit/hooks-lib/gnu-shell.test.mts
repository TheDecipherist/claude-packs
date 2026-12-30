// KWB-584: the env file is sourced before every Bash call and SessionStart fires again on a resume, a clear and a compact:
// a PATH line appended each time made one session's PATH 794 entries long
import { mkdirSync } from 'node:fs';
import { assert, fresh, join, readFileSync, test, writeFileSync } from '../../kit-cli.mts';
import { run } from '../../../global/hooks/gnu-shell.mts';

const lines = (file: string): string[] => readFileSync(file, 'utf8').trimEnd().split('\n');

test('a SessionStart that fires again writes the PATH line once, and cuts the copies an older hook left', () => {
  for (const platform of ['linux', 'darwin']) {
    const file = join(fresh('gnu-shell-'), 'env.sh');
    const pre = fresh('brew-');
    mkdirSync(join(pre, 'opt/gawk/libexec/gnubin'), { recursive: true });
    const where = { platform, pre };
    run(file, '/bin/bash', where);
    const once = lines(file);
    assert.equal(once.length, 2, platform);
    writeFileSync(file, `export OTHER=1\n${`${once.join('\n')}\n`.repeat(96)}`);
    run(file, '/bin/bash', where);
    assert.deepEqual(lines(file), ['export OTHER=1', ...once], `${platform}: one PATH line, one warning, the rest kept`);
  }
});
