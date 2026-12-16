// The user's picture stop on a look (KWB-394), signed by the user and nobody else:
//   ! node .claude/tools/look-stop.mjs <look>... [--note "what I saw"]
//   ! node .claude/tools/look-stop.mjs --due [--note "..."]   every look whose passing report has no stop for its code (KWB-417)
// The `!` prefix runs it as the user, outside every hook; look-gate refuses it from a tool call. It prints what is being signed
// (the report's verdict, each picture with its page row, each side by side to open, each departure from the pictures the report
// admits) and writes `<report>.stop.json` beside the report for the code as the working tree holds it. The session commits that
// file; a landing that changed the look's code needs it (look-gate). It signs nothing that is not proved: a report that fails,
// or judged other code, is refused with why. Exit 0 signed, 1 refused, 2 used wrongly.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { workingKey } from '../hooks/lib/look-key.mjs';
import { contextOf, isMain } from '../hooks/lib/hook-log.mjs';
import { readJson } from '../hooks/lib/json.mjs';
import { readLayout } from '../hooks/lib/layout.mjs';
import { referencesOf, stopPath, waiversOf } from '../hooks/lib/look-stop.mjs';
import { checkoutRoot } from '../hooks/lib/project.mjs';
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** Signs the stop of `name` in `root` (the checkout); its lines go to `say`. Returns the exit code. */
export function sign(root, name, note, say, now) {
    const look = (readLayout(root).looks ?? []).find((l) => l.name === name);
    if (!look) {
        say(`look-stop: no look named "${name}" in .claude/layout.json`);
        return 2;
    }
    const reportPath = look.report ?? `build/evidence/looks/${look.name}.json`;
    if (!existsSync(join(root, reportPath))) {
        say(`look-stop: no report at ${reportPath}: the look gate has not run`);
        return 1;
    }
    let report;
    try {
        report = JSON.parse(readFileSync(join(root, reportPath), 'utf8'));
    }
    catch {
        say(`look-stop: ${reportPath} is not JSON`);
        return 1;
    }
    const key = workingKey(root, process.env, look);
    if (!isObject(report) || report.verdict !== 'pass') {
        say(`look-stop: ${reportPath} does not pass: nothing to sign`);
        return 1;
    }
    if (report.code !== key) {
        say(`look-stop: ${reportPath} judged code ${String(report.code).slice(0, 8)}, the code is ${key.slice(0, 8)}: run the look gate first`);
        return 1;
    }
    const references = referencesOf(look);
    const pages = Array.isArray(report.pages) ? report.pages.filter(isObject) : [];
    const shown = Array.isArray(report.side_by_sides) ? report.side_by_sides.map(String) : [];
    const waivers = waiversOf(report);
    say(`look-stop: signing "${name}" for code ${key.slice(0, 8)}`);
    for (const r of references) {
        const page = pages.find((p) => p.reference === r);
        say(`  picture ${r}${existsSync(join(root, r)) ? '' : ' (NOT ON THIS MACHINE)'}: ${page ? `page ${String(page.verdict)}` : 'no page row'}`);
    }
    for (const s of shown)
        say(`  side by side: ${s}${existsSync(join(root, s)) ? '' : ' (missing)'}`);
    if (!shown.length)
        say('  the report names no side by side ("side_by_sides"): ask for them before you sign');
    for (const w of waivers)
        say(`  departs from the pictures: ${w.what} (${w.why})`);
    const stop = { look: name, code: key, by: 'user', at: now.toISOString(), references, waivers: waivers.map((w) => w.what), said: note };
    writeFileSync(join(root, stopPath(reportPath)), `${JSON.stringify(stop, null, 2)}\n`);
    say(`look-stop: signed, ${stopPath(reportPath)}; the session commits it`);
    return 0;
}
/** The looks `--due` signs (KWB-417): each whose report passes for the code as it stands and holds no stop for that code. A branch
 *  that changed the shared drawing code (src/ui/**) changed every look's key: bandwarp's drawn stack needed 28 stops, one command each. */
export function dueLooks(root) {
    return (readLayout(root).looks ?? []).filter((look) => {
        const reportPath = look.report ?? `build/evidence/looks/${look.name}.json`;
        const report = readJson(join(root, reportPath));
        if (!isObject(report) || report.verdict !== 'pass')
            return false;
        const key = workingKey(root, process.env, look);
        if (report.code !== key)
            return false;
        const stop = readJson(join(root, stopPath(reportPath)));
        return !(isObject(stop) && stop.code === key);
    }).map((look) => look.name);
}
/** Signs each of `names` in turn, every look's lines shown; the worst exit wins. */
export function signAll(root, names, note, say, now) {
    const codes = names.map((name) => sign(root, name, note, say, now));
    say(`look-stop: ${codes.filter((c) => c === 0).length} of ${names.length} signed`);
    return Math.max(0, ...codes);
}
const USAGE = 'usage: node .claude/tools/look-stop.mjs <look>... | --due [--note "..."]\n';
if (isMain(import.meta.url)) {
    const args = process.argv.slice(2);
    const at = args.indexOf('--note');
    const note = at >= 0 ? args[at + 1] ?? '' : '';
    const ctx = contextOf();
    const root = checkoutRoot(ctx.projectDir, join(ctx.cwd, 'x'), ctx.cwd);
    const named = args.filter((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1));
    const names = args.includes('--due') ? dueLooks(root) : named;
    if (args.includes('--due') && !names.length)
        process.stdout.write('look-stop: no look is due (each passing report has its stop)\n');
    process.exitCode = names.length ? signAll(root, names, note, (l) => process.stdout.write(`${l}\n`), new Date()) : args.includes('--due') ? 0 : 2;
    if (!names.length && !args.includes('--due'))
        process.stdout.write(USAGE);
}
