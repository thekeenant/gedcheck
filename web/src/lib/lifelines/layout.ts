// The lifelines chart's layout: which column each ancestor's bar goes in and the years it spans.
//
// Like a pedigree drawn on a time axis: the earliest known ancestors (those with no parents in
// the chart) each take a column, father's side first, and everyone else sits midway between
// their two parents, so the lines converge on the root at the top. A person reached twice
// (pedigree collapse) is placed once; the second child gets a dotted link to them.
import type { Label } from "../../types/generated/Label.ts";
import type { LifePerson } from "../../types/generated/LifePerson.ts";
import type { Lifelines } from "../../types/generated/Lifelines.ts";
import type { Moment } from "../../types/generated/Moment.ts";

/** A bar's years. An end that is not a known year is estimated and drawn faded. */
export interface Span {
  from: number;
  to: number;
  fromKnown: boolean;
  toKnown: boolean;
}

/** Where a person lived, before and after a voyage. */
export interface Homes {
  first: string;
  /** The country after the first voyage that changes it. */
  later?: { year: number; country: string; voyage: Moment };
}

export interface Placed {
  person: LifePerson;
  column: number;
  /** The columns their ancestry takes, from its first earliest ancestor to its last. */
  range: [number, number];
  span: Span;
  homes: Homes;
}

/** A child's link to a parent, drawn where the child is born. */
export interface Link {
  child: Placed;
  parent: Placed;
  label: Label;
  /** The parent was placed for another child first (pedigree collapse). */
  again: boolean;
}

export interface Layout {
  people: Placed[];
  byId: Map<string, Placed>;
  links: Link[];
  columns: number;
  /** The top of the chart (the build year) and the earliest year drawn. */
  top: number;
  bottom: number;
}

/** Ages used to estimate a missing birth from a child's, and a missing death from a birth. */
const FATHER_AGE = 32;
const MOTHER_AGE = 28;
const LIFESPAN = 62;

const NOT_PLACED = "Not placed";

function country(person: LifePerson): string | undefined {
  for (const e of [person.born, person.died]) {
    const c = e?.place?.country;
    if (c !== undefined && c !== NOT_PLACED) return c;
  }
  return undefined;
}

/**
 * The layout of the root and the ancestors with at most `maxGeneration` generations back
 * (all when undefined).
 */
export function layout(data: Lifelines, maxGeneration?: number): Layout {
  const all = new Map<string, LifePerson>(data.people.map((p) => [p.id, p]));
  const within = (id: string | undefined): LifePerson | undefined => {
    if (id === undefined) return undefined;
    const p = all.get(id);
    return p !== undefined && (maxGeneration === undefined || p.generation <= maxGeneration) ? p : undefined;
  };
  const root = all.get(data.root);
  if (root === undefined) {
    return { people: [], byId: new Map(), links: [], columns: 0, top: data.year, bottom: data.year - 100 };
  }

  // The walk: each person's parents first, father's side before mother's. A person with no
  // parents in the chart takes the next column; anyone else sits midway between their parents,
  // or half a column toward the missing one. `again` collects the second and later children of
  // an ancestor reached twice.
  const order: LifePerson[] = [];
  const columnOf = new Map<string, number>();
  const rangeOf = new Map<string, [number, number]>();
  const again: { child: string; parent: string; label: Label }[] = [];
  const childOf = new Map<string, string[]>();
  let next = 0;
  const walk = (p: LifePerson): number => {
    columnOf.set(p.id, Number.NaN);
    const placedParents: number[] = [];
    const ranges: [number, number][] = [];
    let side = 0;
    for (const [link, sign] of [
      [p.father, -1],
      [p.mother, 1],
    ] as const) {
      const parent = within(link?.id);
      if (parent === undefined || link === null) continue;
      childOf.set(parent.id, [...(childOf.get(parent.id) ?? []), p.id]);
      if (columnOf.has(parent.id)) {
        again.push({ child: p.id, parent: parent.id, label: link.label });
        continue;
      }
      placedParents.push(walk(parent));
      const r = rangeOf.get(parent.id);
      if (r !== undefined) ranges.push(r);
      side += sign;
    }
    const column =
      placedParents.length === 0
        ? next++
        : placedParents.length === 2
          ? ((placedParents[0] ?? 0) + (placedParents[1] ?? 0)) / 2
          : (placedParents[0] ?? 0) - side * 0.5;
    columnOf.set(p.id, column);
    rangeOf.set(p.id, ranges.length ? [Math.min(...ranges.map((r) => r[0])), Math.max(...ranges.map((r) => r[1]))] : [column, column]);
    order.push(p);
    return column;
  };
  walk(root);

  // Years: known ones first, then estimates from the generation below, nearest first.
  const spans = new Map<string, Span>();
  const byGeneration = [...order].sort((a, b) => a.generation - b.generation);
  for (const p of byGeneration) {
    const born = p.born === null ? undefined : Math.round((p.born.low + p.born.high) / 2);
    const died = p.died === null ? undefined : Math.round((p.died.low + p.died.high) / 2);
    const kids = (childOf.get(p.id) ?? []).map((c) => spans.get(c)).filter((s): s is Span => s !== undefined);
    const firstChild = kids.length ? Math.min(...kids.map((s) => s.from)) : undefined;
    const lastChild = kids.length ? Math.max(...kids.map((s) => s.from)) : undefined;
    let from = born;
    if (from === undefined && firstChild !== undefined) from = firstChild - (p.sex === "F" ? MOTHER_AGE : FATHER_AGE);
    if (from === undefined && died !== undefined) from = died - LIFESPAN;
    if (from === undefined) from = data.year - 30;
    let to = died;
    if (to === undefined) to = p.living ? data.year : Math.min(data.year, Math.max(from + LIFESPAN, (lastChild ?? from) + 1));
    spans.set(p.id, {
      from,
      to: Math.max(to, from + 1),
      fromKnown: p.born !== null && p.born.high - p.born.low <= 1,
      toKnown: p.living || (p.died !== null && p.died.high - p.died.low <= 1),
    });
  }

  // Countries: a person's own, or the nearest child's, for people with no place.
  const homes = new Map<string, Homes>();
  for (const p of byGeneration) {
    const kid = (childOf.get(p.id) ?? [])[0];
    const first = country(p) ?? (kid === undefined ? undefined : homes.get(kid)?.first) ?? NOT_PLACED;
    const bornIn = p.born?.place?.country;
    const diedIn = p.died?.place?.country;
    const voyage = p.moments.find((m) => m.kind === "voyage");
    let h: Homes = { first: bornIn !== undefined && bornIn !== NOT_PLACED ? bornIn : first };
    if (voyage !== undefined) {
      const arrived = p.moments.find((m) => m.kind === "voyage" && m.title === "Arrived")?.place?.country;
      const later = arrived !== undefined && arrived !== NOT_PLACED ? arrived : diedIn;
      if (later !== undefined && later !== NOT_PLACED && later !== h.first) h = { ...h, later: { year: voyage.year, country: later, voyage } };
      else if (later === undefined && h.first !== "United States") h = { ...h, later: { year: voyage.year, country: "United States", voyage } };
    }
    homes.set(p.id, h);
  }

  // The living have no places: they take a parent's last country, oldest generation first.
  for (const p of [...byGeneration].reverse()) {
    const h = homes.get(p.id);
    if (h === undefined || h.first !== NOT_PLACED) continue;
    for (const link of [p.father, p.mother]) {
      const ph = link === null ? undefined : homes.get(link.id);
      const c = ph?.later?.country ?? ph?.first;
      if (c !== undefined && c !== NOT_PLACED) {
        homes.set(p.id, { first: c });
        break;
      }
    }
  }

  const placed: Placed[] = [];
  for (const p of order) {
    const span = spans.get(p.id);
    const column = columnOf.get(p.id);
    if (span === undefined || column === undefined) continue;
    placed.push({ person: p, column, range: rangeOf.get(p.id) ?? [column, column], span, homes: homes.get(p.id) ?? { first: NOT_PLACED } });
  }
  spread(placed);
  const byId = new Map(placed.map((p) => [p.person.id, p]));
  // Each ancestry's columns, after the spreading.
  const rangeFor = (p: Placed, seenIds: Set<string>): [number, number] => {
    seenIds.add(p.person.id);
    let lo = p.column;
    let hi = p.column;
    for (const link of [p.person.father, p.person.mother]) {
      const q = link === null ? undefined : byId.get(link.id);
      if (q === undefined || seenIds.has(q.person.id)) continue;
      const [a, b] = rangeFor(q, seenIds);
      lo = Math.min(lo, a);
      hi = Math.max(hi, b);
    }
    return [lo, hi];
  };
  for (const p of placed) p.range = rangeFor(p, new Set());

  const links: Link[] = [];
  for (const child of placed) {
    for (const link of [child.person.father, child.person.mother]) {
      const parent = link === null ? undefined : byId.get(link.id);
      if (link === null || parent === undefined) continue;
      links.push({ child, parent, label: link.label, again: again.some((a) => a.child === child.person.id && a.parent === link.id) });
    }
  }
  const bottom = Math.min(...placed.map((p) => p.span.from));
  return {
    people: placed,
    byId,
    links,
    columns: Math.ceil(Math.max(0, ...placed.map((p) => p.column)) + 1),
    top: data.year,
    bottom: Math.floor((bottom - 10) / 50) * 50,
  };
}

/** Years two bars in neighbouring columns must keep apart before they may share a column. */
const CLEAR = 3;

/**
 * Moves bars right, left to right, until any two that share years are at least a column apart,
 * so names beside the bars do not run into the next bar.
 */
function spread(placed: Placed[]): void {
  const sorted = [...placed].sort((a, b) => a.column - b.column);
  const done: Placed[] = [];
  for (const p of sorted) {
    let column = p.column;
    for (const q of done) {
      if (q.column > column - 1 && p.span.from - CLEAR < q.span.to && q.span.from - CLEAR < p.span.to) column = Math.max(column, q.column + 1);
    }
    p.column = column;
    done.push(p);
  }
}

/** The deepest generation whose layout fits in `columns` columns. */
export function generationsThatFit(data: Lifelines, columns: number): number {
  const deepest = Math.max(0, ...data.people.map((p) => p.generation));
  let best = 1;
  for (let g = 1; g <= deepest; g++) {
    if (layout(data, g).columns <= columns) best = g;
    else break;
  }
  return best;
}
