// The evidence filter: which ancestors the chart shows, by the labels on the links that join
// them to the root (docs/EVIDENCE.md). A reader keeps some labels ("Links to show") and allows a
// number of links outside them on the way up; a person shows when their cheapest path to the
// root has no more links outside than that. Single links can be allowed by hand.

import type { Label } from "../../types/generated/Label.ts";
import type { Lifelines } from "../../types/generated/Lifelines.ts";

export const LABELS: readonly Label[] = ["proven", "supported", "traditional", "open"];

export const LABEL_NAMES: Record<Label, string> = {
  proven: "Proven",
  supported: "Supported",
  traditional: "Traditional",
  open: "Open",
};

export interface Preset {
  key: "records" | "supported" | "tradition" | "everything";
  name: string;
  kept: readonly Label[];
}

export const PRESETS: readonly Preset[] = [
  { key: "records", name: "Records only", kept: ["proven"] },
  { key: "supported", name: "Supported", kept: ["proven", "supported"] },
  { key: "tradition", name: "Include tradition", kept: ["proven", "supported", "traditional"] },
  { key: "everything", name: "Everything", kept: LABELS },
];

export interface Filter {
  kept: readonly Label[];
  /** Links outside `kept` allowed on the way up; null allows any number. */
  allow: number | null;
  /** Links allowed one by one, as `linkKey`s. */
  links: readonly string[];
}

export const DEFAULT_FILTER: Filter = { kept: ["proven", "supported"], allow: 0, links: [] };

interface Link {
  id: string;
  label: Label;
}
export interface Linked {
  id: string;
  father: Link | null;
  mother: Link | null;
}

export type Role = "f" | "m";
export const linkKey = (child: string, role: Role): string => `${child}.${role}`;

const parentsOf = (p: Linked): [Role, Link][] => {
  const out: [Role, Link][] = [];
  if (p.father) out.push(["f", p.father]);
  if (p.mother) out.push(["m", p.mother]);
  return out;
};

/** The fewest links outside the filter on any path from the root to each person it reaches. */
export function outside(root: string, people: readonly Linked[], f: Filter): Map<string, number> {
  const byId = new Map(people.map((p) => [p.id, p]));
  const allowed = new Set(f.links);
  const best = new Map<string, number>();
  // A link costs nothing or one, so a queue with two ends finds the cheapest paths.
  const queue: [string, number][] = [[root, 0]];
  while (queue.length > 0) {
    const [id, cost] = queue.shift() as [string, number];
    if (best.has(id)) continue;
    best.set(id, cost);
    const p = byId.get(id);
    if (!p) continue;
    for (const [role, link] of parentsOf(p)) {
      if (best.has(link.id)) continue;
      const free = f.kept.includes(link.label) || allowed.has(linkKey(id, role));
      if (free) queue.unshift([link.id, cost]);
      else queue.push([link.id, cost + 1]);
    }
  }
  return best;
}

/** The people the filter shows. */
export function shownBy(root: string, people: readonly Linked[], f: Filter): Set<string> {
  const counts = outside(root, people, f);
  return new Set([...counts].filter(([, n]) => f.allow === null || n <= f.allow).map(([id]) => id));
}

/** A link the filter cuts, from a person shown to a parent who is not. */
export interface Cut {
  child: string;
  role: Role;
  parent: string;
  label: Label;
  /** People hidden beyond it: the parent and their ancestors not shown another way. */
  beyond: number;
}

export function cuts(people: readonly Linked[], shown: ReadonlySet<string>): Cut[] {
  const byId = new Map(people.map((p) => [p.id, p]));
  const out: Cut[] = [];
  for (const p of people) {
    if (!shown.has(p.id)) continue;
    for (const [role, link] of parentsOf(p)) {
      if (shown.has(link.id)) continue;
      const seen = new Set<string>();
      const stack = [link.id];
      while (stack.length > 0) {
        const id = stack.pop() as string;
        if (seen.has(id) || shown.has(id)) continue;
        seen.add(id);
        const q = byId.get(id);
        if (q) for (const [, l] of parentsOf(q)) stack.push(l.id);
      }
      out.push({ child: p.id, role, parent: link.id, label: link.label, beyond: seen.size });
    }
  }
  return out;
}

/** The labels the tree's links use, in their order of strength. */
export function labelsUsed(people: readonly Linked[]): Label[] {
  const used = new Set(people.flatMap((p) => parentsOf(p).map(([, l]) => l.label)));
  return LABELS.filter((l) => used.has(l));
}

/** The tree with only the people the filter shows, and links to the others removed. */
export function filtered(data: Lifelines, shown: ReadonlySet<string>): Lifelines {
  const keep = <T extends { id: string } | null>(l: T): T | null => (l !== null && shown.has(l.id) ? l : null);
  return {
    ...data,
    people: data.people
      .filter((p) => shown.has(p.id))
      .map((p) => ({ ...p, father: keep(p.father), mother: keep(p.mother) })),
  };
}

/** The filter as the address keeps it: `ev=ps&n=0&allow=I4.f,I9.m`. Defaults are left out. */
export function filterToHash(f: Filter): string[] {
  const out: string[] = [];
  const kept = LABELS.filter((l) => f.kept.includes(l))
    .map((l) => l[0])
    .join("");
  if (kept !== "ps") out.push(`ev=${kept === "" ? "-" : kept}`);
  if (f.allow !== 0) out.push(`n=${f.allow === null ? "all" : f.allow}`);
  if (f.links.length > 0) out.push(`allow=${f.links.join(",")}`);
  return out;
}

export function filterFromHash(h: URLSearchParams): Filter {
  const ev = h.get("ev");
  const kept = ev === null ? DEFAULT_FILTER.kept : LABELS.filter((l) => ev.includes(l[0] ?? ""));
  const n = h.get("n");
  const parsed = n === null ? 0 : n === "all" ? null : Math.min(3, Math.max(0, Math.round(Number(n)) || 0));
  const links = (h.get("allow") ?? "")
    .split(",")
    .filter((s) => /^[\w-]+\.[fm]$/.test(s));
  return { kept, allow: parsed, links };
}

export const sameFilter = (a: Filter, b: Filter): boolean =>
  LABELS.every((l) => a.kept.includes(l) === b.kept.includes(l)) && a.allow === b.allow && a.links.join() === b.links.join();
