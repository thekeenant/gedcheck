// The lifelines chart (lifelines.html): pan and zoom with d3-zoom, and three detail levels.
// The level shown is the higher of the one chosen (Overview, People, Full; remembered in
// localStorage) and the one the zoom allows: a level appears once its text would be at least
// 9 CSS pixels tall.
import { select } from "d3-selection";
import { zoom, zoomIdentity, type D3ZoomEvent } from "d3-zoom";

const KEY = "gedcheck-lifelines-level";
const READABLE = 9;

type Level = 1 | 2 | 3;
const isLevel = (v: number): v is Level => v === 1 || v === 2 || v === 3;

function saved(): Level {
  try {
    const v = Number(localStorage.getItem(KEY));
    return isLevel(v) ? v : 1;
  } catch {
    return 1;
  }
}

function save(level: Level): void {
  try {
    localStorage.setItem(KEY, String(level));
  } catch {
    // Storage may be off; the choice lasts for this page.
  }
}

function start(): void {
  const svg = document.querySelector<SVGSVGElement>("svg.ll");
  const view = svg?.querySelector<SVGGElement>("g.viewport");
  if (!svg || !view) return;
  const nameSize = Number(svg.dataset["name"] ?? "8");
  const detailSize = Number(svg.dataset["detail"] ?? "5.5");
  const labelSize = Number(svg.dataset["label"] ?? "13");
  const box = svg.viewBox.baseVal;
  let chosen = saved();
  let k = 1;

  /** Screen pixels per chart unit at zoom 1, from the viewBox fitted into the frame. */
  const base = (): number => {
    const r = svg.getBoundingClientRect();
    return Math.min(r.width / box.width, r.height / box.height);
  };
  const buttons = [...document.querySelectorAll<HTMLButtonElement>(".ll-controls [data-level]")];
  // Names above the chart and family lines under it hide where they would overlap one of
  // higher priority (lower data-p) at this zoom.
  const labels = [...svg.querySelectorAll<SVGTextElement>(".declutter")].sort(
    (a, b) => Number(a.dataset["p"] ?? "9") - Number(b.dataset["p"] ?? "9"),
  );
  let pending = 0;
  const declutter = (): void => {
    pending = 0;
    const kept: DOMRect[] = [];
    for (const el of labels) {
      el.classList.remove("hidden");
      const box = el.getBoundingClientRect();
      if (box.width === 0) continue;
      const hit = kept.some((k) => box.left < k.right + 4 && k.left < box.right + 4 && box.top < k.bottom && k.top < box.bottom);
      if (hit) el.classList.add("hidden");
      else kept.push(box);
    }
  };
  const update = (): void => {
    const px = base() * k;
    const byZoom: Level = detailSize * px >= READABLE ? 3 : nameSize * px >= READABLE ? 2 : 1;
    svg.dataset["lod"] = String(Math.max(chosen, byZoom));
    svg.style.setProperty("--ll-px", String(px));
    // Once the margins' own era titles are readable, the titles drawn in the bands step aside.
    if (labelSize * px >= READABLE) svg.dataset["zoomed"] = "";
    else delete svg.dataset["zoomed"];
    for (const b of buttons) b.setAttribute("aria-pressed", String(Number(b.dataset["level"]) === chosen));
    if (pending === 0) pending = requestAnimationFrame(declutter);
  };

  const behaviour = zoom<SVGSVGElement, unknown>()
    .scaleExtent([1, 60])
    .on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
      k = event.transform.k;
      view.setAttribute("transform", event.transform.toString());
      update();
    });
  const selection = select(svg);
  selection.call(behaviour);

  for (const b of buttons) {
    b.addEventListener("click", () => {
      const v = Number(b.dataset["level"]);
      if (!isLevel(v)) return;
      chosen = v;
      save(v);
      update();
    });
  }
  document.querySelector<HTMLButtonElement>(".ll-controls [data-fit]")?.addEventListener("click", () => {
    selection.call(behaviour.transform, zoomIdentity);
  });
  // A drag that pans is not a click on the person under it.
  let moved = false;
  svg.addEventListener("pointerdown", () => (moved = false));
  svg.addEventListener("pointermove", (e) => {
    if (e.buttons) moved = true;
  });
  svg.addEventListener("click", (e) => {
    if (moved) e.preventDefault();
  }, true);
  update();
}

start();
