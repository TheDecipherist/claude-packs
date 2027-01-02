// The runner and the prompt `workorder <name>` writes, made in one place: the command writes them with it, and the code laws know
// them by it. A copy of the kit's own file, filled with an order's name, is the kit's code and not the project's (KWB-701).
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readText } from './files.mts';
import { KIT } from './kit-version.mts';

const SOURCES = fileURLToPath(new URL('./workorder/', import.meta.url));
const ORDER_FILE = /^docs\/workorders\/(\w[\w.-]*)\/(run\.sh|PROMPT\.md)$/;

/** The two commands the kit's files name it by: where the project has its own copy, and where npx fetches it. */
export const KIT_FORMS = [`npx --no-install ${KIT}`, `npx ${KIT}`] as const;

export interface OrderValues { name: string; date: string; kit: string }

/** A work order's template with its name, date and kit command in it. */
export const fillOrder = (template: string, { name, date, kit }: OrderValues): string =>
  template.replaceAll('{{name}}', name).replaceAll('{{date}}', date).replaceAll('{{kit}}', kit);

/** True when `text`, at `rel`, is byte for byte the runner or prompt the command writes for the order its folder names. */
export function isGeneratedOrderFile(rel: string, text: string): boolean {
  const found = ORDER_FILE.exec(rel);
  const [name, file] = [found?.[1], found?.[2]];
  if (!name || !file) return false;
  const template = readText(join(SOURCES, file));
  // neither file holds a date; both commands the kit writes are accepted, since a project may have gained its own copy since
  return template !== null && KIT_FORMS.some((kit) => fillOrder(template, { name, date: '', kit }) === text);
}
