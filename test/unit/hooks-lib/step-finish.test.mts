// KWB-573: ending a step is a command that runs the step tool, never its words inside a search, a message or a heredoc.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepFinishes } from '../../../packs/base/hooks/lib/step-finish.mts';

const found = (command: string, step?: string): number => stepFinishes(command, '/p', '/h', step).length;

test('the step tool ending a step is found, in any of its forms', () => {
  for (const command of ['python3 tools/step.py finish W3 --proof "x"', 'step finish', 'cd a && ./step.sh finish', 'echo ok; node tools/step.mjs finish W1'])
    assert.equal(found(command), 1, command);
  assert.equal(found('python3 tools/plan.py finish W1', 'python3 tools/plan.py'), 1);
});

test('its words inside a quoted string or a heredoc are no command', () => {
  for (const command of ['grep -rn "step finish" docs', 'git commit -m "python3 tools/step.py finish"', 'cat > t.mts <<E\npython3 tools/step.py finish\nE', 'python3 tools/step.py start W3'])
    assert.equal(found(command), 0, command);
});
