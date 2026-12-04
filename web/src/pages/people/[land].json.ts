// `people/land.json`, the family land panel under the map: written only for a family with land.
import type { APIRoute, GetStaticPaths } from "astro";
import { data } from "../../lib/data.ts";
import type { LandData } from "../../types/generated/LandData.ts";

export const getStaticPaths = (() =>
  data.land === null ? [] : [{ params: { land: "land" }, props: { land: data.land } }]) satisfies GetStaticPaths;

export const GET: APIRoute<{ land: LandData }> = ({ props }) =>
  new Response(JSON.stringify(props.land), { headers: { "Content-Type": "application/json" } });
