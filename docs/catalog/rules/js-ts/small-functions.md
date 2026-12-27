<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# Functions stay under 50 lines

`small-functions`, a rule of the `js-ts` pack. [Every rule](../../../rules.md) | [Its file](../../../../packs/js-ts/rules/small-functions.md)

A function does one thing and fits on one screen.

Always do:
- Keep a function at 50 lines or fewer, blanks and comments excluded.
- Extract the named steps into their own functions when it grows past that.
- Split a React component whose body is mostly JSX into subcomponents, rather than raising the limit.

Never do:
- Raise the limit to fit a function. Test files are the exception: a `describe` block is a function.

## Check
Where the project has ESLint: `max-lines-per-function` at 50, blank lines and comments skipped, off for test files.
