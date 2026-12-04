// The detail census of a look report (KWB-376): every element the reference picture shows is a row, and a pass on measures
// alone is never a pass. One page passed 80 of 80 rows (colour, depth, type size, positions) with most of its icons, displays,
// typed controls and type names missing, because no row asked whether an element exists. look-gate reads this for every report.
// A report carries:
//   "census": { "<element>": { "kind": "icon" | "badge" | "display" | "diagram" | "caption" | "inset section" | "type-name" | ...,
//                              "present": true, "shows": "name" (a type-name row: the type's name, never its number) } }
//   "census_plants": { "icon-missing": "red", "display-missing": "red", "type-as-number": "red" }   (each kind the census holds)
// KWB-395: present is not alike. A side tab turned from a dark folder tab into a bright green slab and every row stayed green. So
// each kind of component the picture draws (a tab, a knob, a button, a value box, a graph) is a row of kind "component" with
// its crop pair, "side_by_side": "<path>", the reference's crop beside the render's at one size, and the report lists every such
// path in "side_by_sides": the user's stop is signed over them (look-stop.mts).
// No file and no git here: look-gate asks git, this judges.

/** The plant each kind of row must have been seen red on, by the census gate itself. */
export const CENSUS_PLANTS: Readonly<Record<string, string>> = { icon: 'icon-missing', display: 'display-missing', 'type-name': 'type-as-number' };

type Row = { kind?: unknown; present?: unknown; shows?: unknown; side_by_side?: unknown };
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
  const components = rows.filter(([, r]) => r.kind === 'component');
  if (!components.length) return 'its census has no component rows: each kind of component the picture draws (a tab, a knob, a button, a value box, a graph) is a row of kind "component" with its crop pair ("side_by_side"), for the user to see at the stop';
  const bare = components.filter(([, r]) => typeof r.side_by_side !== 'string' || !r.side_by_side).map(([n]) => n);
  if (bare.length) return `its census names components with no crop pair ("side_by_side"): ${listed(bare)}`;
  const seen = isObject(plants) ? plants : {};
  const kinds = new Set(rows.map(([, r]) => String(r.kind)));
  const unseen = Object.entries(CENSUS_PLANTS).filter(([kind, plant]) => kinds.has(kind) && seen[plant] !== 'red').map(([, plant]) => plant);
  if (unseen.length) return `its census gate was not seen red on ${listed(unseen)} ("census_plants"): a census never seen to fail proves nothing`;
  return null;
}
