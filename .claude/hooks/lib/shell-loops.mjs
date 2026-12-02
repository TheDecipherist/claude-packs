const NAME = /^[A-Za-z_]\w*$/;
const MOST_BINDINGS = 64; // a loop over hundreds of words is judged on its first values: each binding writes the same shape
/** A `for NAME in v...` head: its name and its values, [] when a value is a glob or names a variable. */
export function loopHead(words) {
    const name = words[1] ?? '';
    if (words[0] !== 'for' || words[2] !== 'in' || !NAME.test(name))
        return null;
    const values = words.slice(3);
    return [name, values.some((v) => /[*?[]|\$/.test(v)) ? [] : values];
}
/** The bindings of the loop variables these texts name: every combination of their values; a variable of unknown values is
 *  bound to a word that names it, a file in the folder the command runs in, never a path outside it. */
export function loopBindings(texts, loops) {
    const named = Object.keys(loops).filter((name) => texts.some((t) => new RegExp(`\\$(?:\\{${name}\\}|${name}\\b)`).test(t)));
    let bindings = [{}];
    for (const name of named) {
        const values = loops[name]?.length ? loops[name] ?? [] : [`loop-${name}`];
        bindings = bindings.flatMap((b) => values.map((v) => ({ ...b, [name]: v }))).slice(0, MOST_BINDINGS);
    }
    return bindings;
}
