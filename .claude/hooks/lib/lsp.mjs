// The language servers a project would gain from, and which of them this machine lacks (lsp-ready, `claude-packs lsp`, doctor). With one,
// Claude asks for a definition or every caller of a function and gets the answer; without one it greps and reads files to guess it.
// Claude Code takes a language server only from a plugin, the plugin never brings the server's program, and a plugin named in a
// committed settings.json is not installed on the next person's clone: so both halves are looked for here, on this machine.
//   SERVERS                    one row per plugin: its language, its files, its program, how to get it; a new language is one row
//   lspGaps(files, where)      the languages this project has, each with what is missing; [] when every one is served
//   lspNotice(gaps, command)   the gaps as one message, with the command that fills them
import { accessSync, constants, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';
import { asRecord, readJson } from './json.mjs';
const OFFICIAL = 'claude-plugins-official';
/** Where each marketplace is added from. */
export const MARKETPLACES = { [OFFICIAL]: 'anthropics/claude-plugins-official', 'claude-packs-kit': 'TheDecipherist/claude-packs' };
const TS_FILES = /\.(?:[cm]?ts|tsx|[cm]?js|jsx)$/;
const FIRST_NATIVE_TS = 7; // the first TypeScript whose tsc is a language server (tsc --lsp)
const nativeTypeScript = (projectDir) => Number.parseInt(readJson(join(projectDir, 'node_modules/typescript/package.json'))?.version ?? '0', 10) >= FIRST_NATIVE_TS;
const homeOf = (env) => env['HOME'] || homedir();
/** Where `go install` writes: GOBIN, or `bin` under each GOPATH entry, which is `~/go` when unset. Go puts none of them on PATH. */
export const goBins = (env) => (env['GOBIN'] ? [env['GOBIN']] : (env['GOPATH'] || join(homeOf(env), 'go')).split(delimiter).filter(Boolean).map((d) => join(d, 'bin')));
/** In order of choice: where two rows serve one language, either will do, and the first that fits the project is the one named. */
export const SERVERS = [
    { language: 'TypeScript', files: TS_FILES, plugin: 'kit-typescript-lsp@claude-packs-kit', binary: 'node_modules/.bin/tsc', install: { any: 'npm install' }, when: nativeTypeScript },
    { language: 'TypeScript', files: TS_FILES, plugin: `typescript-lsp@${OFFICIAL}`, binary: 'typescript-language-server', install: { any: 'npm install -g typescript-language-server typescript' } },
    { language: 'C and C++', files: /\.(?:c|cc|cpp|cxx|h|hh|hpp|hxx)$/, plugin: `clangd-lsp@${OFFICIAL}`, binary: 'clangd', install: { darwin: 'brew install llvm', linux: 'sudo apt install clangd', win32: 'winget install LLVM.LLVM' } },
    { language: 'Python', files: /\.pyi?$/, plugin: `pyright-lsp@${OFFICIAL}`, binary: 'pyright-langserver', install: { any: 'npm install -g pyright' } },
    { language: 'Go', files: /\.go$/, plugin: `gopls-lsp@${OFFICIAL}`, binary: 'gopls', install: { any: 'go install golang.org/x/tools/gopls@latest' }, lands: goBins },
    { language: 'Rust', files: /\.rs$/, plugin: `rust-analyzer-lsp@${OFFICIAL}`, binary: 'rust-analyzer', install: { any: 'rustup component add rust-analyzer' }, lands: (env) => [join(env['CARGO_HOME'] || join(homeOf(env), '.cargo'), 'bin')] },
    { language: 'Java', files: /\.java$/, plugin: `jdtls-lsp@${OFFICIAL}`, binary: 'jdtls', install: { darwin: 'brew install jdtls' } },
    { language: 'Kotlin', files: /\.kts?$/, plugin: `kotlin-lsp@${OFFICIAL}`, binary: 'kotlin-lsp', install: { darwin: 'brew install JetBrains/utils/kotlin-lsp' } },
    { language: 'C#', files: /\.cs$/, plugin: `csharp-lsp@${OFFICIAL}`, binary: 'csharp-ls', install: { any: 'dotnet tool install --global csharp-ls' }, lands: (env) => [join(homeOf(env), '.dotnet/tools')] },
    { language: 'Swift', files: /\.swift$/, plugin: `swift-lsp@${OFFICIAL}`, binary: 'sourcekit-lsp', install: { darwin: 'xcode-select --install' } },
    { language: 'Ruby', files: /\.(?:rb|rake)$/, plugin: `ruby-lsp@${OFFICIAL}`, binary: 'ruby-lsp', install: { any: 'gem install ruby-lsp' } },
    { language: 'PHP', files: /\.php$/, plugin: `php-lsp@${OFFICIAL}`, binary: 'intelephense', install: { any: 'npm install -g intelephense' } },
    { language: 'Lua', files: /\.lua$/, plugin: `lua-lsp@${OFFICIAL}`, binary: 'lua-language-server', install: { darwin: 'brew install lua-language-server', linux: 'sudo snap install lua-language-server --classic' } },
];
/** Fewer files of a language than this and a server saves nothing: one script in a project of another language is not its language. */
export const ENOUGH_FILES = 5;
const NOT_OWN = /(?:^|\/)(?:\.claude|node_modules|vendor|third_party|dist|build|out)\//;
const real = (path) => { try {
    return realpathSync(path);
}
catch {
    return path;
} };
/** The plugins Claude Code has installed for this user or for one of these checkouts (its own record, never the settings' wish). */
function installedPlugins({ projectDir, mainDir = projectDir, env }) {
    const config = env['CLAUDE_CONFIG_DIR'] || join(env['HOME'] || homedir(), '.claude');
    const record = asRecord(readJson(join(config, 'plugins/installed_plugins.json'))?.plugins) ?? {};
    const here = new Set([real(projectDir), real(mainDir)]);
    return (plugin) => {
        const installs = record[plugin];
        return Array.isArray(installs) && installs.map(asRecord).some((i) => i?.['scope'] === 'user' || (typeof i?.['projectPath'] === 'string' && here.has(real(i['projectPath']))));
    };
}
function runnable(file) {
    try {
        accessSync(file, constants.X_OK);
        return statSync(file).isFile();
    }
    catch {
        return false;
    }
}
function hasBinary(binary, { projectDir, env }) {
    if (binary.includes('/'))
        return runnable(join(projectDir, binary));
    return onPath(binary, env) !== null;
}
/** The first folder on PATH that holds a runnable `binary`, or null. */
export const onPath = (binary, env) => (env['PATH'] ?? '').split(delimiter).filter(Boolean).find((dir) => holds(dir, binary)) ?? null;
export const holds = (dir, binary) => (process.platform === 'win32' ? [`${binary}.exe`, `${binary}.cmd`] : [binary]).some((n) => runnable(join(dir, n)));
/** The folder of its installer's own that holds the program, when PATH does not. */
const landed = (server, env) => server.lands?.(env).find((dir) => holds(dir, server.binary)) ?? null;
/** Each language the project has enough of: its rows that fit the project, in order of choice, and how many files it has. */
export function languagesOf(files, projectDir) {
    const own = files.filter((f) => !NOT_OWN.test(f));
    return [...new Set(SERVERS.map((s) => s.language))].map((language) => {
        const rows = SERVERS.filter((s) => s.language === language && (s.when?.(projectDir) ?? true));
        return { language, rows, count: own.filter((f) => rows[0]?.files.test(f)).length };
    }).filter((l) => l.count >= ENOUGH_FILES);
}
/** Each language the project has enough of with no working server on this machine: its first fitting row, and what that row lacks. */
export function lspGaps(files, where) {
    const installed = installedPlugins(where);
    const gaps = [];
    for (const { rows, count } of languagesOf(files, where.projectDir)) {
        const looked = rows.map((server) => ({ server, count, needsPlugin: !installed(server.plugin), needsBinary: !hasBinary(server.binary, where), offPath: landed(server, where.env),
            install: server.install.any ?? server.install[process.platform] ?? null }));
        const [first] = looked;
        if (first && looked.every((l) => l.needsPlugin || l.needsBinary))
            gaps.push(looked.find((l) => !l.needsPlugin) ?? first);
    }
    return gaps;
}
const program = ({ server, install, offPath }) => (offPath !== null
    ? `${server.binary} on PATH: ${server.binary} is installed in ${offPath}, which is not on PATH. Add it in your shell's profile (export PATH="${offPath}:$PATH")`
    : `the program ${server.binary} (${install ?? `see the plugin's README for how to install it on ${process.platform}`})`);
export const lacks = (gap) => [gap.needsPlugin ? `the plugin ${gap.server.plugin}` : '', gap.needsBinary ? program(gap) : ''].filter(Boolean).join(' and ');
/** `lsp install` has something to do for this gap: a plugin to add, or a program that is not on the machine at all. */
export const installable = (gap) => gap.needsPlugin || (gap.needsBinary && gap.offPath === null);
/** One message for the user and Claude, '' when nothing is missing; `command` is the kit's command as this project runs it. */
export function lspNotice(gaps, command) {
    if (gaps.length === 0)
        return '';
    const rows = gaps.map((g) => `  ${g.server.language} (${g.count} files): missing ${lacks(g)}`);
    return `This project has no working language server for ${gaps.map((g) => g.server.language).join(', ')}, so finding a definition or a caller is done by searching text.\n` +
        `${rows.join('\n')}\n${gaps.some(installable) ? `Install what is missing: ${command} lsp install   (then restart Claude Code)` : 'Then restart Claude Code from a new terminal.'}`;
}
