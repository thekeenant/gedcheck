// lifelines-data.json: the whole tree for the lifelines page, so the reader's evidence filter can
// redraw the chart at the same scale as the page. Record ids are swapped for plain numbers: the
// drawing only matches a voyage to its ship, and the site never shows how the research is filed.
import type { APIRoute } from "astro";
import { data } from "../lib/data.ts";
import { webStyle } from "../lib/lifelines/webstyle.ts";

export const GET: APIRoute = () => {
  const ids = new Map<string, string>();
  const json = JSON.stringify({ style: webStyle(data.lifelines), lifelines: data.lifelines }).replace(/@[A-Za-z0-9_]+@/g, (id) => {
    const known = ids.get(id) ?? `#${ids.size + 1}`;
    ids.set(id, known);
    return known;
  });
  return new Response(json);
};
