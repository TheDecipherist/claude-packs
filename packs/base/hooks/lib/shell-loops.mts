// A `for` loop's variable, for shell-writes: what each command inside the loop writes, judged once for each value the loop gives
// it (KWB-331: `for d in a b; do ln -s $S/$d $d; done` read its target as `/unresolved-d`, outside the project, while
// `ln -sfn $W/$d out/dev/$d` into the build output went through). Values a loop gets from a `$( )` or a glob cannot be known
// here: the variable then stands for one file named for it, in the folder the command runs in.
//   loopHead(words) -> [name, values] | null       a `for NAME in v...` command's head
//   loopBindings(texts, loops) -> [{ name: value }]  one binding for each value of the loop variables these texts name
/** Each loop variable set so far, with its values ([] when they cannot be known). */
export type Loops = Record<string, readonly string[]>;

const NAME = /^[A-Za-z_]\w*$/;
const MOST_BINDINGS = 64;   // a loop over hundreds of words is judged on its first values: each binding writes the same shape

/** A `for NAME in v...` head: its name and its values, [] when a value is a glob or names a variable. */
export function loopHead(words: readonly string[]): [string, string[]] | null {
  const name = words[1] ?? '';
  if (words[0] !== 'for' || words[2] !== 'in' || !NAME.test(name)) return null;
  const values = words.slice(3);
  return [name, values.some((v) => /[*?[]|\$/.test(v)) ? [] : values];
}

/** The bindings of the loop variables these texts name: every combination of their values; a variable of unknown values is
 *  bound to a word that names it, a file in the folder the command runs in, never a path outside it. */
export function loopBindings(texts: readonly string[], loops: Loops): Record<string, string>[] {
  const named = Object.keys(loops).filter((name) => texts.some((t) => new RegExp(`\\$(?:\\{${name}\\}|${name}\\b)`).test(t)));
  let bindings: Record<string, string>[] = [{}];
  for (const name of named) {
    const values = loops[name]?.length ? loops[name] ?? [] : [`loop-${name}`];
    bindings = bindings.flatMap((b) => values.map((v) => ({ ...b, [name]: v }))).slice(0, MOST_BINDINGS);
  }
  return bindings;
}
