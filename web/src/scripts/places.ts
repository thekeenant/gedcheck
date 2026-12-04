// The Places page: a filter that opens every place whose name matches, and opens the place a
// link points at (places.html#pl-...), with the places around it.
import { nameKey } from "./name-key.ts";

const input = document.querySelector<HTMLInputElement>("#place-filter");
const count = document.getElementById("place-count");
const places = [...document.querySelectorAll<HTMLDetailsElement>("details.place")];
const named = places.map((d) => [d, nameKey(d.querySelector(".place-name")?.textContent ?? "")] as const);

/** The enclosing place of a place in the list. */
const outer = (d: Element): HTMLDetailsElement | null => d.parentElement?.closest<HTMLDetailsElement>("details.place") ?? null;

function openTo(el: Element): void {
  for (let d: Element | null = el; d; d = outer(d)) if (d instanceof HTMLDetailsElement) d.open = true;
}

function fromHash(): void {
  const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  if (target) {
    openTo(target);
    target.scrollIntoView();
  }
}
window.addEventListener("hashchange", fromHash);
fromHash();

if (input && count) {
  input.addEventListener("input", () => {
    const words = nameKey(input.value).split(" ").filter(Boolean);
    if (!words.length) {
      for (const d of places) {
        d.hidden = false;
        d.open = false;
      }
      count.hidden = true;
      return;
    }
    const hits = named.filter(([, k]) => words.every((w) => k.includes(w))).map(([d]) => d);
    const keep = new Set<HTMLDetailsElement>();
    for (const d of hits) {
      for (let a: HTMLDetailsElement | null = d; a; a = outer(a)) keep.add(a);
      for (const c of d.querySelectorAll<HTMLDetailsElement>("details.place")) keep.add(c);
    }
    for (const d of places) {
      d.hidden = !keep.has(d);
      d.open = keep.has(d) && !hits.includes(d) ? true : hits.includes(d);
    }
    count.textContent = hits.length ? `${hits.length} place${hits.length === 1 ? "" : "s"}` : "No place by that name";
    count.hidden = false;
  });
}
