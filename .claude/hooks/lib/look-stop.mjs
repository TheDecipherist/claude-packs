/** Where a look's stop is kept: beside its report. */
export const stopPath = (report) => `${report.replace(/\.json$/u, '')}.stop.json`;
/** The tool the user runs to sign a stop, as a command names it. */
export const STOP_TOOL = /look-stop\.mjs\b/u;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
/** Every picture a look is drawn from: `references` when the look lists them, else its one `reference`. */
export const referencesOf = (look) => {
    const many = strings(look.references);
    return many.length ? many : look.reference ? [look.reference] : [];
};
/** The departures from the pictures a report admits: its `waivers`, each `{ "what", "why" }` (KWB-397), or a map of what to why
 *  (KWB-416: bandwarp's warp-main kept eleven as a map, read as none, so a stop would have landed them unaccepted). */
export const waiversOf = (report) => {
    const waivers = isObject(report) ? report.waivers : undefined;
    if (isObject(waivers))
        return Object.entries(waivers).map(([what, why]) => ({ what, why: String(why ?? '') }));
    const rows = Array.isArray(waivers) ? waivers : [];
    return rows.filter(isObject).map((r) => ({ what: String(r.what ?? ''), why: String(r.why ?? '') }));
};
/** Why a report's pages do not cover its look's pictures, or null (KWB-396): one passing page row per reference, by path. */
export function pagesFault(report, references) {
    if (!references.length)
        return 'the look names no reference picture';
    const pages = isObject(report) && Array.isArray(report.pages) ? report.pages.filter(isObject) : [];
    if (references.length === 1 && !pages.length)
        return null; // one picture, one report: the report is its page
    const passed = new Set(pages.filter((p) => p.verdict === 'pass').map((p) => String(p.reference ?? '')));
    const missing = references.filter((r) => !passed.has(r));
    if (!missing.length)
        return null;
    return `${missing.length} of ${references.length} reference pictures have no passing page row (report "pages": [{ "reference", "verdict" }]): ` +
        missing.slice(0, 6).map((r) => `"${r}"`).join(', ') + (missing.length > 6 ? ', ...' : '');
}
/** Why a stop does not let the look land, or null: the user's, for this code, over every waiver the report admits. */
export function stopFault(text, key, report) {
    const how = 'the user signs it after looking at the side by sides: `! node .claude/tools/look-stop.mjs <look>`';
    if (text === null)
        return `no user's stop (${how})`;
    let stop;
    try {
        stop = JSON.parse(text);
    }
    catch {
        return 'its stop is not JSON';
    }
    if (!isObject(stop) || stop.by !== 'user')
        return `its stop is not the user's (${how})`;
    if (stop.code !== key)
        return `the user's stop was for code ${String(stop.code).slice(0, 8)}, the code is now ${key.slice(0, 8)}: the user has not seen this (${how})`;
    const accepted = new Set(strings(stop.waivers));
    const unseen = waiversOf(report).filter((w) => !accepted.has(w.what)).map((w) => w.what);
    if (unseen.length)
        return `the report admits departures the user's stop never accepted: ${unseen.map((w) => `"${w}"`).join(', ')}`;
    return null;
}
/** Programs that only read a file they are given: a segment led by one reads the signing tool's source and signs nothing (KWB-415). */
const READERS = new Set(['cat', 'head', 'tail', 'less', 'more', 'grep', 'egrep', 'rg', 'wc', 'file', 'stat', 'ls', 'diff', 'git', 'bat']);
/** Whether `command` runs the signing tool: a segment names it and is not led by a reader (env assignments skipped). */
export function runsStopTool(command) {
    return command.split(/[;&|\n()`]+/u).some((segment) => {
        if (!STOP_TOOL.test(segment))
            return false;
        const words = segment.trim().split(/\s+/u).filter((w) => !/^\w+=/u.test(w));
        return !READERS.has(words[0] ?? '');
    });
}
/** Why a tool call may not write `paths` or run `command`, or null: a stop is the user's alone. */
export function signFault(paths, command) {
    const stops = paths.filter((p) => /\.stop\.json$/u.test(p));
    if (stops.length)
        return `writes ${stops.join(', ')}: a look's stop is the user's, written only by their own \`! node .claude/tools/look-stop.mjs <look>\``;
    if (runsStopTool(command))
        return 'runs look-stop: only the user signs a look\'s stop, with the `!` prefix in their own prompt; show them the side by sides and ask';
    return null;
}
