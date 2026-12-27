<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-code-after-midline-comment

`no-code-after-midline-comment`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/no-code-after-midline-comment.json)

A // put in the middle of a line swallows every statement after it, and it still compiles (it happened five times in one step). A comment goes at the end of the line, after the code. The pattern stays within one line: a line ending in a comment, followed by a line of code, is fine.

The rule it holds: [comment-goes-after-the-code](../../rules/base/comment-goes-after-the-code.md).

## The pattern

Flags `m`.

```
^(?!.*https?://)[ \t]*[^\s/][^\n]*?[^"\n]//[^\n]*?(?:[;{}:,]|\)|[ \t])[ \t]*(?:[A-Za-z_]\w*(?:\.\w+|->\w+|\[[^\]\n]*\])*[ \t]*[-+*/|&]?=[ \t]*[^=\s][^;\n]*|return\b[^;\n]*|[A-Za-z_]\w*(?:::\w+)*\([^;\n]*\))[ \t]*;[ \t]*}?[ \t]*$
```

## Refused

```
    c.power = p;   // its share c.pitch = t.pitch; c.energy = e;
    const size_t i = d.trav;   // kicked after if (d.trav < 0 || !live) return;
```

## Passes

```
    c.power = p;   // its share: a = b in the text, never code
    open(url);   // see https://x.y/a?b=c;
// a = b; whole-line comments are prose
launchNote(w, L, from, set); // fire( in a comment
    x = f();   // the note
    return y;
    a();   // the note
    go(x);
```
