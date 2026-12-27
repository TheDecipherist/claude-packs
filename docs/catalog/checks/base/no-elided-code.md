<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-elided-code

`no-elided-code`, a lesson check of the `base` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/base/checks/no-elided-code.json)

Written source with an elided part (rest of code, existing code, implement here, a bare ... line) loses the code it stood for, and still looks finished. A spread (...args, [...a]) is code and never fires: the pattern reads only a comment's words or a line that is nothing but dots.

The rule it holds: [no-elided-code](../../rules/base/no-elided-code.md).

It reads `**/*.{js,mjs,cjs,ts,mts,tsx,jsx,go,rs,c,cc,cpp,h,hpp,java,kt,swift,cs}`, leaving out `**/*.test.*`, `**/test/**`, `**/tests/**`, `**/*.d.ts`, `**/*.d.mts`.

## The pattern

Flags `mi`, mode `forbid`.

```
(?:(?:\/\/|\/\*|--)[ \t]*\.{3}[ \t]*(?:existing|rest|other|remaining|previous|same|unchanged)\b|(?:\/\/|\/\*)[ \t]*(?:rest of (?:the )?(?:code|file|function|implementation)|implement (?:here|me)|your code here)\b|^[ \t]*\.\.\.[ \t]*$)
```

## Refused

```
function run() {
  start();
  // ... existing code
  stop();
}
```

## Passes

```
function run(...args) {
  const all = [...args, 1];
  return call(...all);
}
// the rest of the file is the same helper: see lib/x for why
```
