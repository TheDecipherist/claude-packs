const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The value at a dotted key path of the layout (`guards.instrument.artwork`), or undefined. */
function at(layout, path) {
    let v = layout;
    for (const k of path.split('.'))
        v = v !== null && typeof v === 'object' ? v[k] : undefined; // a layout is the project's own keys
    return v;
}
/** Whether a match stands: not on a marked line, not excused by the file, not excused by the project's layout. */
export function standing(rules, m, lineText, text, layout) {
    if (rules.marker && new RegExp(`(?://|#)\\s*${escape(rules.marker)}:\\s*\\S`).test(lineText))
        return false;
    if (rules.except) {
        const filled = rules.except.replace(/\\k<(\w+)>/g, (_k, name) => escape(m.groups?.[name] ?? '\u0000'));
        if (new RegExp(filled, 'm').test(text))
            return false;
    }
    for (const [path, pattern] of Object.entries(rules.layoutExcept ?? {})) {
        const set = layout ? at(layout, path) : undefined;
        if (set !== undefined && set !== null && set !== false && set !== '' && new RegExp(pattern).test(m[0]))
            return false;
    }
    return true;
}
