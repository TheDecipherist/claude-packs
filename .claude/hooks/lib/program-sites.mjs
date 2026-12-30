// program-sites: the small readers of a write site in a program's text (program-writes.mts): the receiver a method is called on, the
// mode an open() is given and the keyword argument of a call.
// The receiver of a method call: the postfix expression that ends just before text[dot].
export function receiverBefore(text, dot) {
    let k = dot - 1;
    while (k >= 0) {
        const c = text[k] ?? '';
        if (c === ')' || c === ']') {
            const open = c === ')' ? '(' : '[';
            let depth = 0;
            for (; k >= 0; k -= 1) {
                if (text[k] === c)
                    depth += 1;
                else if (text[k] === open && --depth === 0)
                    break;
            }
            k -= 1;
        }
        else if (c === '\x02')
            k = text.lastIndexOf('\x01', k) - 1;
        else if (/[\w$.]/.test(c))
            k -= 1;
        else
            break;
    }
    return text.slice(k + 1, dot);
}
export function modeOp(m) {
    if (m === null)
        return 'write';
    if (/^\+?>>|a/.test(m))
        return 'append';
    if (/^\+</.test(m) || /r\+/.test(m))
        return 'edit';
    return /[wx>]|\+/.test(m) ? 'write' : null;
}
export const kw = (args, name) => args.find((a) => new RegExp(`^${name}\\s*=`).test(a))?.replace(/^\w+\s*=\s*/, '');
