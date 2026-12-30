// A check whose fix is exact carries it as data ("fix": { "find", "replace" }), and a tool write that only such checks would
// refuse goes through corrected (KWB-603): the lines it added are rewritten in the tool's own input and judged again. Anything
// left over, and every write by the shell, is refused as before.
import type { HookEvent, ToolInput } from './types.d.mts';

export interface Fix { find: string; replace: string }
/** One added line a check matched, with that check's exact fix when it has one. */
export interface Added { id: string; text: string; fix?: Fix | undefined }
export interface Fixed { input: ToolInput; notes: string[] }

const TOOLS: ReadonlySet<string> = new Set(['Write', 'Edit', 'MultiEdit']);

/** The tool input with every added line rewritten by its check's fix, or null when one has none or the tool is not rewritten. */
export function fixedInput(event: HookEvent, added: readonly Added[]): Fixed | null {
  const input = event.tool_input;
  if (!input || !TOOLS.has(String(event.tool_name)) || !added.every((a) => a.fix)) return null;
  const notes = new Set<string>();
  const mend = (text: string): string => text.split('\n').map((line, at) => added.reduce((now, a) => {
    if (!a.fix || now.trim() !== a.text) return now;
    const next = now.replace(new RegExp(a.fix.find, 'g'), a.fix.replace);
    if (next !== now) notes.add(`[${a.id}] line ${at + 1} of the text written: \`${now.trim()}\` became \`${next.trim()}\``);
    return next;
  }, line)).join('\n');
  const of = (value: unknown): Record<string, unknown> => (typeof value === 'string' ? { v: mend(value) } : {});
  const field = (name: string, value: unknown): Record<string, unknown> => ('v' in of(value) ? { [name]: of(value)['v'] } : {});
  const edits = Array.isArray(input.edits)
    ? { edits: input.edits.map((e) => ({ ...e as Record<string, unknown>, ...field('new_string', (e as Record<string, unknown>)['new_string']) })) }
    : {};
  const out = { ...input, ...field('content', input.content), ...field('new_string', input.new_string), ...edits } as ToolInput;
  return notes.size ? { input: out, notes: [...notes] } : null;
}
