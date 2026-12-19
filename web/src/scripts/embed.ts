// The embed pages (embed/fan.html): set up for showing inside another website's iframe.
// Loaded in <head>: the `theme` in the address (light or dark) applies before the page paints,
// and anything else follows the reader's device. Once the page is built, the "From" link points
// at the person's full page, and while the page is framed it tells the parent window how tall
// it is ({ gedcheckEmbed: "fan", person, height }) whenever that changes, so the frame can fit it.

const params = new URLSearchParams(location.search);
const theme = params.get("theme");
if (theme === "light" || theme === "dark") document.documentElement.dataset["theme"] = theme;

const person = params.get("person") ?? "";

// The frame only ever shows the chart: every link in it, the chart's SVG wedges included (the
// page's <base target="_blank"> covers only HTML links), opens its page in a new tab.
document.addEventListener(
  "click",
  (e) => {
    const link = e.target instanceof Element ? e.target.closest("a") : null;
    const href = link?.getAttribute("href") ?? link?.getAttribute("xlink:href");
    // A click the chart cancelled (the end of a drag) opens nothing.
    if (!href || href.startsWith("#") || e.defaultPrevented) return;
    e.preventDefault();
    window.open(new URL(href, location.href).href, "_blank", "noopener");
  },
);

document.addEventListener("DOMContentLoaded", () => {
  const from = document.getElementById("from");
  if (from instanceof HTMLAnchorElement && /^[A-Za-z0-9_-]{1,64}$/.test(person)) {
    from.href = new URL(`../people/${person}.html`, location.href).href;
  }
  if (window.parent === window) return;
  const post = (): void => {
    window.parent.postMessage({ gedcheckEmbed: "fan", person, height: document.documentElement.scrollHeight }, "*");
  };
  new ResizeObserver(post).observe(document.body);
});
