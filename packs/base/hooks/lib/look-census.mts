// The detail census of a look report (KWB-376): every element the reference picture shows is a row, and a pass on measures
// alone is never a pass. One page passed 80 of 80 rows (colour, depth, type size, positions) with most of its icons, displays,
// typed controls and type names missing, because no row asked whether an element exists. look-gate reads this for every report.
// A report carries:
//   "census": { "<element>": { "kind": "icon" | "badge" | "display" | "diagram" | "caption" | "inset section" | "type-name" | ...,
//                              "present": true, "shows": "name" (a type-name row: the type's name, never its number) } }
//   "census_plants": { "icon-missing": "red", "display-missing": "red", "type-as-number": "red" }   (each kind the census holds)
// No file and no git here: look-gate asks git, this judges.

/** The plant each kind of row must have been seen red on, by the census gate itself. */
export const CENSUS_PLANTS: Readonly<Record<string, string>> = { icon: 'icon-missing', display: 'display-missing', 'type-name': 'type-as-number' };

type Row = { kind?: unknown; present?: unknown; shows?: unknown };
const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const listed = (names: readonly string[]): string => names.map((n) => `"${n}"`).join(', ');

/** Why a report's census does not let it pass, or null. */
export function censusFault(census: unknown, plants: unknown): string | null {
  if (!isObject(census) || !Object.keys(census).length) {
    return 'it has no detail census: a pass on measures alone is no pass. List every element the picture shows (icons, badges, displays, ' +
      'drawn diagrams, captions, inset sections, type names) as a "census" row, each found in the render (analyse-reference-look)';
  }
  const rows = Object.entries(census).map(([name, r]) => [name, (isObject(r) ? r : {}) as Row] as const);
  const gone = rows.filter(([, r]) => r.present !== true).map(([n]) => n);
  if (gone.length) return `its census finds ${gone.length} element${gone.length > 1 ? 's' : ''} of the picture missing from the render: ${listed(gone)}`;
  const numbers = rows.filter(([, r]) => r.kind === 'type-name' && r.shows !== 'name').map(([n]) => n);
  if (numbers.length) return `its census finds a type shown as a number, not its name: ${listed(numbers)}`;
  const seen = isObject(plants) ? plants : {};
  const kinds = new Set(rows.map(([, r]) => String(r.kind)));
  const unseen = Object.entries(CENSUS_PLANTS).filter(([kind, plant]) => kinds.has(kind) && seen[plant] !== 'red').map(([, plant]) => plant);
  if (unseen.length) return `its census gate was not seen red on ${listed(unseen)} ("census_plants"): a census never seen to fail proves nothing`;
  return null;
}
