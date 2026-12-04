// people/people.json: everyone in the tree, for the family chart, the fan chart and the
// relationship finder.
import type { APIRoute } from "astro";
import { data } from "../../lib/data.ts";
import { jsonLines } from "../../lib/json.ts";

export const GET: APIRoute = () => new Response(jsonLines(data.peopleData));
