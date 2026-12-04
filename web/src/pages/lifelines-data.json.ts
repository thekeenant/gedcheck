// lifelines-data.json: the whole tree for the lifelines page, so the reader's evidence filter can
// redraw the chart at the same scale as the page. It carries only what the drawing uses: the
// research notes behind the history file are left out, and record ids become plain tokens (the
// drawing only matches a voyage to its ship).
import type { APIRoute } from "astro";
import { data } from "../lib/data.ts";
import { webStyle } from "../lib/lifelines/webstyle.ts";
import type { Lifelines } from "../types/generated/Lifelines.ts";

export const GET: APIRoute = () => {
  const l = data.lifelines;
  const history = l.history;
  const lean: Lifelines = {
    ...l,
    history:
      history === null
        ? null
        : {
            ...history,
            eras: history.eras.map((e) => ({ ...e, candidates: [] })),
            events: history.events.map((e) => ({ ...e, candidates: [] })),
            family: history.family.map((f) => ({ ...f, source: "", candidates: [] })),
            ships: history.ships.map((s) => ({ ...s, evidence: "", candidates: [] })),
          },
  };
  const ids = new Map<string, string>();
  const json = JSON.stringify({ style: webStyle(l), lifelines: lean }).replace(/@[A-Za-z0-9_]+@/g, (id) => {
    const known = ids.get(id) ?? `ref-${ids.size + 1}`;
    ids.set(id, known);
    return known;
  });
  return new Response(json);
};
