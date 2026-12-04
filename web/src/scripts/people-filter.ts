// The filter box on people/index.html. Matches every typed word against each entry by its
// search key (name-key.ts), so other spellings of a name match too; "?q=name" from the site's
// search box fills it in, and a single match opens that person's page.
import { nameKey } from "./name-key.ts";

const input = document.querySelector<HTMLInputElement>("#filter");
const count = document.getElementById("filter-count");
const letters = document.querySelector<HTMLElement>("main p.toc");
const items = [...document.querySelectorAll<HTMLLIElement>("main ul li")].map((li) => [li, nameKey(li.textContent ?? "")] as const);
const heads = [...document.querySelectorAll<HTMLElement>("main h2")];

function run(box: HTMLInputElement, counter: HTMLElement): HTMLLIElement[] {
  const words = nameKey(box.value).split(" ").filter(Boolean);
  const shown: HTMLLIElement[] = [];
  for (const [li, text] of items) {
    const hit = words.every((w) => text.includes(w));
    li.hidden = !hit;
    if (hit) shown.push(li);
  }
  for (const h of heads) {
    const list = h.nextElementSibling;
    const empty = list !== null && [...list.children].every((li) => li instanceof HTMLElement && li.hidden);
    h.hidden = empty;
    if (list instanceof HTMLElement) list.hidden = empty;
  }
  if (letters) letters.hidden = words.length > 0;
  counter.hidden = words.length === 0;
  counter.textContent = shown.length === 1 ? "1 person found" : `${shown.length} people found`;
  return shown;
}

if (input && count) {
  input.addEventListener("input", () => run(input, count));
  const q = new URLSearchParams(location.search).get("q");
  if (q) {
    input.value = q;
    const shown = run(input, count);
    const link = shown.length === 1 ? shown[0]?.querySelector("a") : null;
    if (link) location.replace(link.href);
  }
}
