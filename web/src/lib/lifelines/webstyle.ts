// The page's drawing style, worked out once from the whole tree so that every evidence filter
// draws at the same scale; and a build-time check that the filter's counts match the export's.

import type { Lifelines } from "../../types/generated/Lifelines.ts";
import { outside, PRESETS } from "./evidence.ts";
import { layout } from "./layout.ts";
import { WEB_STYLE, type Style } from "./svg.ts";
import type { WebData } from "./web.ts";

export function webStyle(all: Lifelines): Style {
  // A small tree gets wider columns and fewer units a year, so it fills the screen.
  const shape = layout(all);
  const column = Math.min(48, Math.max(WEB_STYLE.column, 1100 / Math.max(1, shape.columns)));
  const span = Math.max(1, shape.top - shape.bottom);
  const year = Math.min(WEB_STYLE.year, Math.max(2.5, ((shape.columns * column + WEB_STYLE.gutter * 2) * 0.75) / span));
  // The page needs little margin: the eras are listed beside the chart, not in it.
  return { ...WEB_STYLE, column, year, gutter: column * 2 };
}

/** Stops the build if the page's filter would count links differently from the export. */
export function checkOutside(all: Lifelines): void {
  for (const preset of PRESETS) {
    if (preset.key === "everything") continue;
    const counts = outside(all.root, all.people, { kept: preset.kept, allow: null, links: [] });
    for (const p of all.people) {
      const want = p.outside[preset.key];
      const got = counts.get(p.id);
      if (got !== undefined && got !== want) throw new Error(`lifelines: ${p.id} has ${got} links outside "${preset.name}", the export says ${want}`);
    }
  }
}

/** Stops the build if a land, service or place mark is drawn off its person's bar. */
export function checkMarks(web: WebData): void {
  const byId = new Map(web.people.map((p) => [p.id, p]));
  const marks = [...web.moments.map((m) => ({ ...m, what: `${m.kind} ${m.year}` })), ...web.places.map((f) => ({ ...f, what: f.title }))];
  for (const m of marks) {
    const p = byId.get(m.person);
    if (!p) throw new Error(`lifelines: "${m.what}" is drawn for ${m.person}, who is not on the chart`);
    if (Math.abs(m.x - p.x) > 0.5 || m.y < p.top - 0.5 || m.y > p.bottom + 0.5) throw new Error(`lifelines: "${m.what}" is drawn off ${p.name}'s bar`);
  }
}
