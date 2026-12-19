// shell-traps reads a command through the kit's shell-lex. `global add` copies the real file to hooks/lib/shell-lex.mjs beside
// shell-traps (lib/global.mts FILES), so the import `./lib/shell-lex.mts` holds in the kit's tree and in ~/.claude (KWB-453).
export { simpleCommands } from '../../../packs/base/hooks/lib/shell-lex.mts';
