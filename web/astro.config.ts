import { defineConfig } from "astro/config";
import { templateAssets } from "./src/lib/template-assets.ts";

// Static pages at the same paths as the Rust-built site: src/pages/people/index.astro becomes
// people/index.html, not people.html.
export default defineConfig({
  output: "static",
  outDir: process.env["GEDCHECK_OUT"] ?? "./dist",
  build: { format: "preserve" },
  // The pages keep the line breaks the components write, so a diff against the Rust-built
  // site stays readable.
  compressHTML: false,
  integrations: [templateAssets()],
});
