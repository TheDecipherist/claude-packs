// KWB-456: stay-inside lets exactly one shape of Bash call begin a project: a single run of the project's own start-project tool.
import { assert, test } from '../../kit-cli.mts';
import { isStartProjectRun } from '../../../packs/base/hooks/lib/start-project-run.mts';

const root = '/work/projects/current';
const ok = (cmd: string, cwd = root): boolean => isStartProjectRun(cmd, cwd, [root], '/work');

test('the tool\'s own run passes, by absolute, relative and home-relative path, with its flags', () => {
  assert.ok(ok(`node ${root}/.claude/tools/start-project.mjs jupiter80 --sources ~/Downloads/J --no-kit`));
  assert.ok(ok('node .claude/tools/start-project.mjs jupiter80'));
  assert.ok(ok('node ~/projects/current/.claude/tools/start-project.mjs x', '/work/elsewhere'));
  assert.equal(ok('node ~/projects/other/.claude/tools/start-project.mjs x', '/work/elsewhere'), false, 'another project\'s tool is not this project\'s');
  assert.ok(ok('node /work/projects/current/.claude/tools/start-project.mjs x --root /work/projects', '/'));
});

test('anything else in the call refuses it: a chain, a redirect, a substitution, a heredoc, another program or another root', () => {
  const t = 'node .claude/tools/start-project.mjs x';
  for (const cmd of [`${t} && rm -rf y`, `${t}; rm y`, `${t} | tee /tmp/z`, `${t} > /tmp/z`, `${t} "$(rm y)"`, `${t} \`rm y\``, `cd /tmp && ${t}`, `${t} &`,
    `${t}\nrm y`, 'node .claude/tools/other.mjs x', 'node /tmp/start-project.mjs x', 'python .claude/tools/start-project.mjs x', `${t} --root /tmp`, `${t} --root`,
    `cat <<'E' > /tmp/x\nhi\nE`]) assert.equal(ok(cmd), false, cmd);
});
