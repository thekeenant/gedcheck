// The printable posters: one SVG per level and width (docs/FORMAT.md, `posters` in eras.json).
import type { APIRoute, GetStaticPaths } from "astro";
import { data } from "../lib/data.ts";
import { posterFile, posterStyle, posters } from "../lib/lifelines/poster.ts";
import { draw } from "../lib/lifelines/svg.ts";
import { POSTER_CSS } from "../lib/lifelines/theme.ts";
import type { Poster } from "../types/generated/Poster.ts";

export const getStaticPaths = (() =>
  posters(data.lifelines).map((poster) => ({
    params: { size: posterFile(poster).replace(/^lifelines-poster-/, "").replace(/\.svg$/, "") },
    props: { poster },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const { poster } = props as { poster: Poster };
  const style = posterStyle(data.lifelines, poster, `${data.site.title}: lifelines`);
  const drawn = draw(data.lifelines, style);
  const heightCm = (drawn.height / drawn.width) * poster.widthCm;
  const svg = drawn.svg.replace(
    /^<svg /,
    `<?xml version="1.0" encoding="utf-8"?>\n<svg class="poster" width="${poster.widthCm}cm" height="${heightCm.toFixed(1)}cm" `,
  ).replace(/<defs>/, `<style>${POSTER_CSS}</style><defs>`);
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
};
