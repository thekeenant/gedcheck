// Family lines: runs of the tree where a surname passes from father to child. A mother starts
// her own line. The chart labels the lines big enough to read as a stream of the family.
import type { Layout, Placed } from "./layout.ts";

export interface FamilyLine {
  key: string;
  surname: string;
  /** The people in it, nearest generation first. */
  people: string[];
  /** Its columns and years, in drawing units and years. */
  x0: number;
  x1: number;
  from: number;
  to: number;
  generations: number;
}

/** The last word of a name, without bracketed variants. */
export function surname(name: string): string {
  const words = name.replace(/\(.*?\)/g, "").replace(/\|.*?\|/g, "").trim().split(/\s+/);
  return words[words.length - 1] ?? name;
}

/** A surname folded for comparison: case, accents and doubled letters set aside. */
function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/(.)\1/g, "$1");
}

/** The lines with at least `minGenerations` generations or `minPeople` people. `cx` gives a
 * person's column centre in drawing units. */
export function familyLines(lay: Layout, cx: (p: Placed) => number, column: number, minGenerations = 3, minPeople = 8): FamilyLine[] {
  const parent = new Map<string, string>();
  const find = (id: string): string => {
    let r = id;
    while (parent.has(r)) r = parent.get(r) ?? r;
    return r;
  };
  for (const p of lay.people) {
    const f = p.person.father;
    if (f === null) continue;
    const father = lay.byId.get(f.id);
    if (father === undefined || father === p) continue;
    if (fold(surname(father.person.name)) !== fold(surname(p.person.name))) continue;
    const a = find(p.person.id);
    const b = find(father.person.id);
    if (a !== b) parent.set(b, a);
  }
  const groups = new Map<string, Placed[]>();
  for (const p of lay.people) {
    if (p.person.living && p.person.born === null) continue;
    const root = find(p.person.id);
    const g = groups.get(root) ?? [];
    g.push(p);
    groups.set(root, g);
  }
  const out: FamilyLine[] = [];
  for (const [root, members] of groups) {
    const gens = new Set(members.map((m) => m.person.generation));
    if (gens.size < minGenerations && members.length < minPeople) continue;
    members.sort((a, b) => a.person.generation - b.person.generation);
    const first = members[0];
    if (first === undefined) continue;
    const xs = members.map(cx);
    out.push({
      key: `l${out.length}`,
      surname: surname(lay.byId.get(root)?.person.name ?? first.person.name),
      people: members.map((m) => m.person.id),
      x0: Math.min(...xs) - column / 2,
      x1: Math.max(...xs) + column / 2,
      from: Math.min(...members.map((m) => m.span.from)),
      to: Math.max(...members.map((m) => m.span.to)),
      generations: gens.size,
    });
  }
  return out.sort((a, b) => a.x0 - b.x0);
}
