// The map moved into the Places page; old links to people/map.html land there.
import type { APIRoute } from "astro";

export const GET: APIRoute = () =>
  new Response(
    '<!doctype html>\n<meta charset="utf-8">\n<title>Places</title>\n' +
      '<meta http-equiv="refresh" content="0; url=places.html">\n' +
      '<link rel="canonical" href="places.html">\n<a href="places.html">Places</a>\n',
    { headers: { "Content-Type": "text/html" } },
  );
