// A lesson check whose fix is exact is applied, not refused (KWB-603): the write goes through corrected and the writer is told what
// changed. Whatever needs judgement stays a refusal.
import { parseJson, toJson } from '../../../packs/base/hooks/lib/json.mts';
import { readFileSync } from 'node:fs';
import { assert, fresh, join, mkdirSync, test, writeFileSync } from '../../kit-cli.mts';
import { hook as lessons } from '../../../packs/base/hooks/lesson-checks.mts';
import { contextOf } from '../../../packs/base/hooks/lib/hook-log.mts';
import type { HookEvent, Verdict } from '../../../packs/base/hooks/lib/types.d.mts';

const dir = fresh('auto-fix-');
mkdirSync(join(dir, '.claude/checks'), { recursive: true });
for (const [pack, id] of [['shell', 'sh-rm-guarded'], ['shell', 'sh-quote-arguments'], ['docker', 'no-crlf-in-scripts']] as const) {
  const check = parseJson(readFileSync(`packs/${pack}/checks/${id}.json`, 'utf8')) as Record<string, unknown>;
  writeFileSync(join(dir, `.claude/checks/${id}.json`), toJson({ ...check, concepts: [], globs: ['**/*.sh'] }));
}

const judge = (tool: string, input: Record<string, unknown>): Verdict => {
  const event: HookEvent = { hook_event_name: 'PreToolUse', tool_name: tool, tool_input: input, cwd: dir };
  return lessons(event, contextOf({ projectDir: dir, cwd: dir, env: { CLAUDE_PROJECT_DIR: dir } })) as Verdict;
};
interface Said { hookSpecificOutput: { updatedInput: Record<string, string>; additionalContext: string; permissionDecision?: string } }
const said = (v: Verdict): Said['hookSpecificOutput'] => (parseJson(v.stdout) as Said).hookSpecificOutput;
const file = join(dir, 'a.sh');

test('an unguarded rm -rf comes out guarded and allowed, and the writer is told (KWB-603)', () => {
  const v = judge('Write', { file_path: file, content: 'work=x\ntrap \'rm -rf "$work"\' EXIT\nrm -rf "${out}/b"\n' });
  assert.equal(v.code, 0, v.stderr);
  assert.equal(said(v).updatedInput['content'], 'work=x\ntrap \'rm -rf "${work:?}"\' EXIT\nrm -rf "${out:?}/b"\n');
  assert.match(said(v).additionalContext, /sh-rm-guarded.*line 2[\s\S]*\$\{work:\?\}/);
  assert.equal(said(v).permissionDecision, undefined, 'the normal permission flow is kept');
});

test('an Edit is corrected in its new_string only', () => {
  writeFileSync(file, 'echo hi\n');
  const v = judge('Edit', { file_path: file, old_string: 'echo hi', new_string: 'rm -rf "$d"' });
  assert.equal(v.code, 0, v.stderr);
  assert.deepEqual(said(v).updatedInput, { file_path: file, old_string: 'echo hi', new_string: 'rm -rf "${d:?}"' });
});

test('CRLF line ends of a script are taken out', () => {
  const v = judge('Write', { file_path: join(dir, 'b.sh'), content: '#!/bin/sh\r\necho hi\r\n' });
  assert.equal(said(v).updatedInput['content'], '#!/bin/sh\necho hi\n');
});

test('a hit with no exact fix refuses the whole write, the fixable one with it', () => {
  assert.equal(judge('Write', { file_path: join(dir, 'c.sh'), content: 'rm -rf "$a"\ncp $b "$c"\n' }).code, 2);
  assert.equal(judge('Write', { file_path: join(dir, 'd.sh'), content: 'rm -rf "${a:-/x}"\n' }).code, 2);
  assert.equal(judge('Bash', { command: `printf 'rm -rf "$a"\\n' > ${join(dir, 'e.sh')}` }).code, 2, 'a shell write is not rewritten');
});
