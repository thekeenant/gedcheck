// What every page gets after its body is built, as the Rust build does it: anchored section
// headings, the nav link for its section marked, and versioned links to the shared assets.
import { versions } from "./template-assets.ts";

/** The path from a page back to the site root: "" at the top, "../" under people/. */
export function rootFor(path: string): string {
  return "../".repeat(path.split("/").length - 1);
}

/** The pages the site nav links to, from the root. */
const NAV_PAGES: readonly string[] = [
  "index.html",
  "people/index.html",
  "people/places.html",
  "tree.html",
  "lifelines.html",
  "people/finds.html",
  "people/stories.html",
  "people/open.html",
  "about.html",
];

/**
 * The nav link a page belongs under: the link to the page itself when the nav has one, household
 * pages under Stories, every other page under people/ under People.
 */
function sectionOf(path: string): string | undefined {
  if (NAV_PAGES.includes(path)) return path;
  if (path.startsWith("people/family-")) return "people/stories.html";
  if (path.startsWith("people/")) return "people/index.html";
  return undefined;
}

/** Marks the site nav's link for the page's section with aria-current, and only that one. */
export function markCurrent(path: string, html: string): string {
  const start = html.indexOf('<nav aria-label="Site">');
  if (start < 0) return html;
  const close = html.indexOf("</nav>", start);
  const end = close < 0 ? html.length : close;
  let nav = html.slice(start, end).replaceAll(' aria-current="page"', "");
  const target = sectionOf(path);
  if (target !== undefined) {
    const href = `href="${rootFor(path)}${target}"`;
    const at = nav.indexOf(href);
    if (at >= 0) {
      const after = at + href.length;
      nav = `${nav.slice(0, after)} aria-current="page"${nav.slice(after)}`;
    }
  }
  return html.slice(0, start) + nav + html.slice(end);
}

function stripTags(s: string): string {
  return s.replace(/<[^>]*>/g, "");
}

/** Lower-case words joined by hyphens; letters outside ASCII (ø, å) are kept. */
function slug(s: string): string {
  let out = "";
  for (const c of s.toLowerCase()) {
    if (/[\p{L}\p{N}]/u.test(c)) out += c;
    else if (out !== "" && !out.endsWith("-")) out += "-";
  }
  return out.replace(/-+$/, "");
}

/**
 * Every section heading (h2) gets an id, from its text unless it has one, and a small "#" link to
 * itself, so a section can be linked directly.
 */
export function anchorHeadings(body: string): string {
  const used = new Set<string>();
  return body.replace(/<h2( [^>]*)?>([\s\S]*?)<\/h2>/g, (_whole, attrs: string | undefined, inner: string) => {
    const own = attrs?.match(/id="([^"]*)"/)?.[1];
    let id = own;
    if (id === undefined) {
      const base = slug(stripTags(inner)) || "section";
      id = base;
      for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
    }
    used.add(id);
    const withId = own === undefined ? `${attrs ?? ""} id="${id}"` : (attrs ?? "");
    return `<h2${withId}>${inner} <a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h2>`;
  });
}

/**
 * Adds each shared asset's version to links to it: `style.css"` becomes `style.css?v=…"`. An old
 * version, as a hand-written page may carry, is replaced.
 */
export function stamp(html: string): string {
  let out = html;
  for (const [path, version] of versions) {
    const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`${escaped}(\\?v=[0-9a-f]*)?"`, "g"), `${path}?v=${version}"`);
  }
  return out;
}

/**
 * Text escaped as the Rust build escapes it, apostrophes included. Astro escapes `'` in text but
 * not in attribute values, so the head's attributes go through this to match.
 */
export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
