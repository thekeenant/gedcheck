// The printable posters: one SVG per level and width (docs/FORMAT.md, `posters` in eras.json).
import type { APIRoute, GetStaticPaths } from "astro";
import { data } from "../lib/data.ts";
import { posterFile, posterStyle, posterTree, posterVariants } from "../lib/lifelines/poster.ts";
import { draw } from "../lib/lifelines/svg.ts";
import { POSTER_CSS } from "../lib/lifelines/theme.ts";
import type { Poster } from "../types/generated/Poster.ts";

export const getStaticPaths = (() =>
  posterVariants(data.lifelines).map(({ poster, everything }) => ({
    params: { size: posterFile(poster, everything).replace(/^lifelines-poster-/, "").replace(/\.svg$/, "") },
    props: { poster, everything },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const { poster, everything } = props as { poster: Poster; everything: boolean };
  const tree = posterTree(data.lifelines, everything);
  const style = posterStyle(tree, poster, `${data.site.title}: lifelines${everything ? " (every link, records or not)" : ""}`);
  const drawn = draw(tree, style);
  const heightCm = (drawn.height / drawn.width) * poster.widthCm;
  const svg = drawn.svg.replace(
    /^<svg /,
    `<?xml version="1.0" encoding="utf-8"?>\n<svg class="poster" width="${poster.widthCm}cm" height="${heightCm.toFixed(1)}cm" `,
  ).replace(/<defs>/, `<style>${POSTER_CSS}</style><defs>`);
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
};
