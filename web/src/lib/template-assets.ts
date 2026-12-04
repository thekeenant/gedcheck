// The shared stylesheet and browser scripts from template/, copied unchanged into the built site,
// and their content versions for cache busting. The scripts there are built from src/scripts/ by
// scripts/build-assets.ts. MapLibre, which the Places map runs on, comes from its npm package
// into assets/vendor/ with its licence.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

// Resolved from the working directory (web/, where the npm scripts run): bundling moves this
// module, so its own URL does not point into the repository.
const template = `${resolve(process.cwd(), "../template")}/`;

/** Every copied file, by its path from the site root: `style.css`, `assets/map.js`. */
function files(): string[] {
  const scripts = readdirSync(`${template}assets`)
    .filter((name) => name.endsWith(".js"))
    .sort()
    .map((name) => `assets/${name}`);
  return ["style.css", ...scripts];
}

/** MapLibre's files, from web/, and their names under assets/vendor/. */
const VENDOR: ReadonlyArray<readonly [string, string]> = [
  ["node_modules/maplibre-gl/dist/maplibre-gl.js", "maplibre-gl.js"],
  ["node_modules/maplibre-gl/dist/maplibre-gl.css", "maplibre-gl.css"],
  ["node_modules/maplibre-gl/LICENSE.txt", "LICENSE.txt"],
];

/** The first four bytes of the file's SHA-256, in hex, as the Rust build stamps it. */
function version(path: string): string {
  return createHash("sha256").update(readFileSync(`${template}${path}`)).digest("hex").slice(0, 8);
}

/** Each copied file's path and version. */
export const versions: ReadonlyArray<readonly [string, string]> = files().map(
  (path) => [path, version(path)] as const,
);

export function templateAssets(): AstroIntegration {
  return {
    name: "gedcheck-template-assets",
    hooks: {
      "astro:build:done": ({ dir }) => {
        const out = fileURLToPath(dir);
        mkdirSync(`${out}assets`, { recursive: true });
        for (const path of files()) {
          copyFileSync(`${template}${path}`, `${out}${path}`);
        }
        mkdirSync(`${out}assets/vendor`, { recursive: true });
        for (const [from, to] of VENDOR) {
          copyFileSync(resolve(process.cwd(), from), `${out}assets/vendor/${to}`);
        }
      },
    },
  };
}
