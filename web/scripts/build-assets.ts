// Bundles each browser script in src/scripts/ into one plain script at template/assets/<name>.js,
// the file the Rust-built pages and the Astro pages both load. Each is a self-contained IIFE
// (classic <script> tags, document.currentScript intact), built by Vite one entry at a time
// because an IIFE build takes a single entry.
//
//   node scripts/build-assets.ts          write template/assets/*.js
//   node scripts/build-assets.ts --check  fail when the committed files differ from a fresh build
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";

/** The scripts a page loads, by their file name in template/assets. */
const SCRIPTS = ["embed", "family", "fan", "lifelines", "map", "names", "people-filter", "places", "relate", "suggest", "theme", "tree"] as const;

const web = resolve(import.meta.dirname, "..");
const assets = resolve(web, "../template/assets");

async function bundle(name: string, outDir: string): Promise<void> {
  await build({
    configFile: false,
    root: web,
    logLevel: "warn",
    build: {
      outDir,
      emptyOutDir: false,
      // Readable in the browser and in review: these are small, and the site serves them as is.
      minify: false,
      target: "es2022",
      lib: {
        entry: resolve(web, `src/scripts/${name}.ts`),
        formats: ["iife"],
        name: "gedcheck",
        fileName: () => `${name}.js`,
      },
      rolldownOptions: {
        output: { banner: `// Built from web/src/scripts/${name}.ts by \`npm run build:assets\`. Do not edit.` },
      },
    },
  });
}

async function main(): Promise<void> {
  const check = process.argv.includes("--check");
  const outDir = check ? mkdtempSync(join(tmpdir(), "gedcheck-assets-")) : assets;
  try {
    for (const name of SCRIPTS) await bundle(name, outDir);
    if (!check) return;
    const stale = SCRIPTS.filter((name) => {
      const fresh = readFileSync(join(outDir, `${name}.js`), "utf8");
      let committed = "";
      try {
        committed = readFileSync(join(assets, `${name}.js`), "utf8");
      } catch {
        // Missing counts as stale.
      }
      return fresh !== committed;
    });
    if (stale.length) {
      process.stderr.write(`template/assets is out of date for ${stale.join(", ")}: run npm run build:assets\n`);
      process.exitCode = 1;
    }
  } finally {
    if (check) rmSync(outDir, { recursive: true, force: true });
  }
}

await main();
