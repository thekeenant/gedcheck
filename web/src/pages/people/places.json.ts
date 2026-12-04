// `people/places.json`, the map's places, one to a line as the Rust build writes it.
import type { APIRoute } from "astro";
import { data } from "../../lib/data.ts";

export const GET: APIRoute = () =>
  new Response(`{"places":[\n${data.map.places.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`, {
    headers: { "Content-Type": "application/json" },
  });
