const TOOLS = new Set(['Write', 'Edit', 'MultiEdit']);
/** The tool input with every added line rewritten by its check's fix, or null when one has none or the tool is not rewritten. */
export function fixedInput(event, added) {
    const input = event.tool_input;
    if (!input || !TOOLS.has(String(event.tool_name)) || !added.every((a) => a.fix))
        return null;
    const notes = new Set();
    const mend = (text) => text.split('\n').map((line, at) => added.reduce((now, a) => {
        if (!a.fix || now.trim() !== a.text)
            return now;
        const next = now.replace(new RegExp(a.fix.find, 'g'), a.fix.replace);
        if (next !== now)
            notes.add(`[${a.id}] line ${at + 1} of the text written: \`${now.trim()}\` became \`${next.trim()}\``);
        return next;
    }, line)).join('\n');
    const of = (value) => (typeof value === 'string' ? { v: mend(value) } : {});
    const field = (name, value) => ('v' in of(value) ? { [name]: of(value)['v'] } : {});
    const edits = Array.isArray(input.edits)
        ? { edits: input.edits.map((e) => ({ ...e, ...field('new_string', e['new_string']) })) }
        : {};
    const out = { ...input, ...field('content', input.content), ...field('new_string', input.new_string), ...edits };
    return notes.size ? { input: out, notes: [...notes] } : null;
}
