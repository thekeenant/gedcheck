// One person's family on the lifelines chart: their ancestors, their descendants among the
// people drawn, or both (their line). The chart is the root's ancestry, so a person's
// descendants on it are the lines from them down to the root.
//
// Each choice is worked out once over the whole tree; the evidence filter then decides who of
// those it shows, so the two work together.

import type { Linked } from "./evidence.ts";

export type Rel = "desc" | "anc" | "line";
export const RELS: readonly Rel[] = ["anc", "desc", "line"];

export interface Scope {
  /** The person's id. */
  of: string;
  rel: Rel;
}

const walk = (start: string, known: ReadonlySet<string>, next: (id: string) => readonly string[]): Set<string> => {
  const seen = new Set<string>();
  if (!known.has(start)) return seen;
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i] as string;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const n of next(id)) if (!seen.has(n)) queue.push(n);
  }
  return seen;
};

/** The person and everyone above them. */
export function ancestorsOf(people: readonly Linked[], id: string): Set<string> {
  const byId = new Map(people.map((p) => [p.id, p]));
  return walk(id, new Set(byId.keys()), (q) => {
    const p = byId.get(q);
    return p === undefined ? [] : [p.father?.id, p.mother?.id].filter((x): x is string => x !== undefined);
  });
}

/** The person and every line down from them. */
export function descendantsOf(people: readonly Linked[], id: string): Set<string> {
  const children = new Map<string, string[]>();
  for (const p of people)
    for (const l of [p.father, p.mother]) {
      if (l === null) continue;
      const list = children.get(l.id);
      if (list === undefined) children.set(l.id, [p.id]);
      else list.push(p.id);
    }
  return walk(id, new Set(people.map((p) => p.id)), (q) => children.get(q) ?? []);
}

/** Generations back from `root` to each of their ancestors, by the shortest way. */
export function generationsFrom(people: readonly Linked[], root: string): Map<string, number> {
  const byId = new Map(people.map((p) => [p.id, p]));
  const out = new Map<string, number>();
  if (!byId.has(root)) return out;
  out.set(root, 0);
  const queue = [root];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i] as string;
    const p = byId.get(id);
    const g = (out.get(id) ?? 0) + 1;
    for (const l of [p?.father, p?.mother])
      if (l != null && byId.has(l.id) && !out.has(l.id)) {
        out.set(l.id, g);
        queue.push(l.id);
      }
  }
  return out;
}

/** The people a choice keeps, before the evidence filter. */
export function inScope(people: readonly Linked[], s: Scope): Set<string> {
  if (s.rel === "anc") return ancestorsOf(people, s.of);
  if (s.rel === "desc") return descendantsOf(people, s.of);
  return new Set([...ancestorsOf(people, s.of), ...descendantsOf(people, s.of)]);
}

/** The people in `ids`, with only the links between them. */
const among = (people: readonly Linked[], ids: ReadonlySet<string>): Linked[] =>
  people
    .filter((p) => ids.has(p.id))
    .map((p) => ({
      id: p.id,
      father: p.father !== null && ids.has(p.father.id) ? p.father : null,
      mother: p.mother !== null && ids.has(p.mother.id) ? p.mother : null,
    }));

/**
 * Who the chart shows: of the people the evidence filter shows (`shown`), those the choice keeps
 * by links the filter shows, joined to whoever the chart is drawn from. When the filter hides the
 * person themselves, the choice is set aside and `shown` comes back as it is.
 */
export function narrow(people: readonly Linked[], root: string, shown: ReadonlySet<string>, s: Scope | null): Set<string> {
  if (s === null || !shown.has(s.of)) return new Set(shown);
  const seen = among(people, shown);
  const keep = inScope(seen, s);
  return ancestorsOf(among(seen, keep), scopeRoot(root, s));
}

/** Whom the chart is drawn from: the person, for their ancestors; otherwise the root. */
export const scopeRoot = (root: string, s: Scope | null): string => (s !== null && s.rel === "anc" ? s.of : root);

/** The choice as the address keeps it: `of=I12&rel=desc`. */
export const scopeToHash = (s: Scope | null): string[] => (s === null ? [] : [`of=${s.of}`, `rel=${s.rel}`]);

export function scopeFromHash(h: URLSearchParams): Scope | null {
  const of = h.get("of");
  if (of === null || !/^[\w-]+$/.test(of)) return null;
  const rel = h.get("rel");
  return { of, rel: RELS.find((r) => r === rel) ?? "desc" };
}

export const sameScope = (a: Scope | null, b: Scope | null): boolean => (a === null ? b === null : b !== null && a.of === b.of && a.rel === b.rel);

/** What the chip says: "descendants of Ada Example". */
export const scopeWords = (s: Scope, name: string): string =>
  s.rel === "anc" ? `ancestors of ${name}` : s.rel === "desc" ? `descendants of ${name}` : `${name}'s line`;
