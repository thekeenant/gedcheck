// The gedcheck image's entrypoint: builds a family's website from the family repository mounted
// at $FAMILY (default /family) and, for `serve`, serves it on $PORT (default 8080).
//
//   serve            build into /tmp/site, then serve it (the default)
//   build [out]      build into out (default $FAMILY/dist; mount the family read-write)
//   validate         check the tree only
//   gedcheck ...     run the gedcheck command line directly
//
// The steps are those of `cargo xtask site` (xtask/src/site.rs): export, the Astro build,
// finish, check-site. YEAR sets the privacy year (default: this year).

import { spawnSync } from "node:child_process";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, resolve } from "node:path";

const family = resolve(process.env.FAMILY ?? "/family");
const year = process.env.YEAR ?? String(new Date().getFullYear());
const port = Number(process.env.PORT ?? "8080");
const web = "/opt/gedcheck/web";
const tree = "data/tree.ged";

function run(what: string, cmd: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = {}): void {
  console.log(`\n== ${what}`);
  const result = spawnSync(cmd, args, { cwd, stdio: "inherit", env: { ...process.env, ...env } });
  if (result.status !== 0) {
    console.error(`${what} failed (exit ${result.status ?? result.signal})`);
    process.exit(result.status ?? 1);
  }
}

function requireFamily(): void {
  if (!existsSync(join(family, "family.toml"))) {
    console.error(
      `No family.toml in ${family}. Mount a family repository there, for example:\n` +
        `  docker run --rm -p 8080:8080 -v "$PWD:/family:ro" gedcheck`,
    );
    process.exit(2);
  }
}

function build(out: string): void {
  requireFamily();
  const data = "/tmp/site-data";
  run("gedcheck export", "gedcheck", ["export", tree, data, "--year", year], family);
  run("Astro build", "npm", ["run", "-s", "build"], web, {
    GEDCHECK_DATA: join(data, "site-data.json"),
    GEDCHECK_OUT: out,
  });
  run("gedcheck finish", "gedcheck", ["finish", tree, out], family);
  run("gedcheck check-site", "gedcheck", ["check-site", tree, out, "--year", year], family);
  giveToFamilyOwner(out);
  console.log(`\nbuilt ${out}`);
}

// The container runs as root, so files it writes into a mounted folder would belong to root on
// the host. Hand the output to whoever owns the folder it was written into.
function giveToFamilyOwner(out: string): void {
  if (process.getuid?.() !== 0 || out.startsWith("/tmp/")) return;
  const owner = statSync(existsSync(dirname(out)) ? dirname(out) : family);
  if (owner.uid === 0) return;
  spawnSync("chown", ["-R", `${owner.uid}:${owner.gid}`, out], { stdio: "inherit" });
}

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".pbf": "application/x-protobuf",
  ".wasm": "application/wasm",
};

function serve(root: string): void {
  createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
    let file = normalize(join(root, path));
    if (!file.startsWith(root)) {
      res.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
    if (!existsSync(file) || !statSync(file).isFile()) {
      const missing = join(root, "404.html");
      res.writeHead(404, { "content-type": types[".html"] });
      if (existsSync(missing)) createReadStream(missing).pipe(res);
      else res.end("Not found");
      return;
    }
    res.writeHead(200, { "content-type": types[extname(file).toLowerCase()] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  }).listen(port, () => {
    console.log(`\nServing ${root} at http://localhost:${port}/ (Ctrl+C to stop)`);
  });
}

const [command = "serve", ...rest] = process.argv.slice(2);
switch (command) {
  case "serve": {
    const out = "/tmp/site";
    build(out);
    serve(out);
    break;
  }
  case "build":
    build(resolve(rest[0] ?? join(family, "dist")));
    break;
  case "validate":
    requireFamily();
    run("gedcheck validate", "gedcheck", ["validate", tree], family);
    break;
  case "gedcheck":
    run("gedcheck", "gedcheck", rest, family);
    break;
  default:
    console.error(`Unknown command "${command}". Use serve, build [out], validate or gedcheck ...`);
    process.exit(2);
}
