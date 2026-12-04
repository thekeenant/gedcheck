// search.json: every person, place and page, for the search box and the results page.
import type { APIRoute } from "astro";
import { data } from "../lib/data.ts";
import { jsonLines } from "../lib/json.ts";

export const GET: APIRoute = () => new Response(jsonLines(data.search));
