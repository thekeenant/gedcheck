// The family's pages as data, from the site-data.json that `gedcheck export` writes. The types
// are generated from the Rust view models (`cargo xtask gen-types`), so the exporter and the
// site agree on its shape.
import { readFileSync } from "node:fs";
import type { SiteData } from "../types/generated/SiteData.ts";

function load(): SiteData {
  const path = process.env["GEDCHECK_DATA"];
  if (path === undefined || path === "") {
    throw new Error("GEDCHECK_DATA is not set: give the path to site-data.json from `gedcheck export`");
  }
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (typeof parsed !== "object" || parsed === null || !("people" in parsed) || !("site" in parsed)) {
    throw new Error(`${path} is not a gedcheck site-data.json`);
  }
  // The file is written by the exporter from the same types; only its outline is checked here.
  return parsed as SiteData;
}

export const data: SiteData = load();
