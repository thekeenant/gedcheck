// The lifelines chart (lifelines.html), a full-screen view of every ancestor on one time axis.
//
// The drawing (bars, links, era tints, voyage marks) comes built; this script pans and zooms it
// with d3-zoom and writes everything that must stay readable over it at screen size: names,
// faces, ships, the year axis, the world timeline and the list of what was happening in the
// years in view. What shows is decided by the detail level (the one chosen, raised by zooming in)
// and by room: a label or picture that would overlap another is left out, never shrunk.
// The view lives in the address (#x=…&y=…&z=…&lod=…&p=…), so a link reopens it.
import { select } from "d3-selection";
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomTransform } from "d3-zoom";
import type { Lifelines } from "../types/generated/Lifelines.ts";
import { cuts, DEFAULT_FILTER, filtered, filterFromHash, filterToHash, LABEL_NAMES, labelsUsed, linkKey, PRESETS, sameFilter, shownBy, type Cut, type Filter } from "../lib/lifelines/evidence.ts";
import { draw, type Style } from "../lib/lifelines/svg.ts";
import { generationsFrom, narrow, sameScope, scopeFromHash, scopeRoot, scopeToHash, scopeWords, type Rel, type Scope } from "../lib/lifelines/lineage.ts";
import { fitAll, frameBox, MAX_ZOOM, minZoom } from "../lib/lifelines/zoom.ts";
import type { WebData, WebEra, WebLine, WebMoment, WebPerson, WebPlace, WebPortrait, WebVoyage } from "../lib/lifelines/web.ts";

type Level = 1 | 2 | 3;
const isLevel = (v: number): v is Level => v === 1 || v === 2 || v === 3;
const LEVEL_NAMES: Record<Level, string> = { 1: "overview", 2: "people", 3: "full" };
const KEY = "gedcheck-lifelines-level";

/** Screen sizes, in CSS pixels. */
const NAME_PX = 13;
const DETAIL_PX = 11.5;
const FACE_SMALL: [number, number] = [33, 44];
const FACE_LARGE: [number, number] = [48, 64];
const SHIP: [number, number] = [78, 52];
const PLACE: [number, number] = [72, 54];
/** Room above the chart for the root, parents and grandparents by name. */
const HEADER = 124;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
const hits = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function readLevel(): Level {
  try {
    const v = Number(localStorage.getItem(KEY));
    return isLevel(v) ? v : 1;
  } catch {
    return 1;
  }
}

function saveLevel(level: Level): void {
  try {
    localStorage.setItem(KEY, String(level));
  } catch {
    // Storage may be off; the choice lasts for this visit.
  }
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls !== "") e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

function start(): void {
  const frame = document.querySelector<HTMLDivElement>(".ll-frame");
  const svg0 = frame?.querySelector<SVGSVGElement>("svg.ll");
  const view0 = svg0?.querySelector<SVGGElement>("g.viewport");
  const over = frame?.querySelector<HTMLDivElement>(".ll-over");
  const json = document.getElementById("ll-data")?.textContent;
  if (!frame || !svg0 || !view0 || !over || json === undefined || json === null) return;
  let svg: SVGSVGElement = svg0;
  let view: SVGGElement = view0;
  // The drawing and its data change when the reader changes the evidence filter.
  let data = JSON.parse(json) as WebData;
  let byId = new Map(data.people.map((p) => [p.id, p]));
  const axis = document.querySelector<HTMLDivElement>(".ll-axis");
  const mini = document.querySelector<HTMLDivElement>(".ll-mini");
  const rail = document.querySelector<HTMLElement>(".ll-rail");
  const railList = rail?.querySelector<HTMLOListElement>("ol") ?? null;
  const card = document.querySelector<HTMLDivElement>(".ll-card");
  const under = frame.querySelector<HTMLDivElement>(".ll-under");
  const heads = document.querySelector<HTMLDivElement>(".ll-heads");
  const leaders = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  leaders.setAttribute("class", "ll-leaders");
  const measure = document.createElement("canvas").getContext("2d");
  const width = (text: string, px: number, weight: number): number => {
    if (measure === null) return text.length * px * 0.55;
    measure.font = `${weight} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    return measure.measureText(text).width;
  };

  let chosen = readLevel();
  let t: ZoomTransform = zoomIdentity;
  let focus: string | null = null;
  // People the reader tapped keep their names.
  const tapped = new Set<string>();
  let movingTimer = 0;
  // Whether the reader has panned or zoomed (or opened a saved view): if not, a new filter refits.
  let moved = false;
  let highlighted: string | null = null;
  let lineOn: string | null = null;
  // Width and time can be stretched apart: ax and ay multiply the zoom on each axis.
  let ax = 1;
  let ay = 1;
  let mode: "both" | "time" | "width" = "both";
  const ASPECT: [number, number] = [0.25, 8];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Screen pixels per drawing unit at zoom 1: the drawing's width fitted to the frame's. */
  // The frame's size, read once and again on resize: reading it in every coordinate made the
  // browser check its layout thousands of times a frame.
  let frameW = frame.clientWidth;
  let frameH = frame.clientHeight;
  const base = (): number => frameW / data.width;
  const phone = (): boolean => frameW < 700;
  /** The part of the frame not under the pinned axis, timeline and rail. */
  const inset = (): Rect => {
    const w = frameW;
    const h = frameH;
    const open = rail?.classList.contains("closed") === false;
    if (phone()) return { x: 40, y: 84, w: w - 40, h: h - 84 - (open ? 132 : 40) };
    const left = 92 + 44 + (open ? 250 : 0);
    return { x: left, y: 26, w: w - left, h: h - 26 };
  };
  const sx = (x: number): number => t.k * ax * base() * x + t.x;
  const sy = (y: number): number => t.k * ay * base() * y + t.y;
  const dx = (screenX: number): number => (screenX - t.x) / (t.k * ax * base());
  const yearAt = (screenY: number): number => data.top - ((screenY - t.y) / (t.k * ay * base()) - data.chartTop) / data.yearUnit;
  const yOfYear = (year: number): number => data.chartTop + (data.top - year) * data.yearUnit;

  /** Zoomed all the way out, the whole chart fits the view, whatever the stretch. */
  const lowestZoom = (): number => {
    const r = inset();
    return minZoom({ w: r.w, h: r.h }, { w: data.width, h: data.height }, base(), ax, ay);
  };
  // While the chart moves, the drawing and its labels are moved as pictures (one transform each,
  // which the browser composites) and only the axis and timeline are redrawn; once it has been
  // still for 120 ms everything is drawn afresh at the new view. Drawing it all on every frame
  // took up to seconds a frame on a large tree.
  let settled = { k: t.k, x: t.x, y: t.y, ax, ay };
  let settleTimer = 0;
  let previewFrame = 0;
  const layers = (): (HTMLElement | SVGElement)[] => [svg, over, ...(under ? [under] : [])];
  const preview = (): void => {
    previewFrame = 0;
    const fx = (t.k * ax) / (settled.k * settled.ax);
    const fy = (t.k * ay) / (settled.k * settled.ay);
    const move = `translate(${t.x - fx * settled.x}px, ${t.y - fy * settled.y}px) scale(${fx}, ${fy})`;
    for (const l of layers()) l.style.transform = move;
    const r = inset();
    drawAxis(r);
    drawMini(r);
  };
  /** Draws the chart itself at the current view and drops the moving pictures. */
  const settle = (): void => {
    window.clearTimeout(settleTimer);
    if (previewFrame !== 0) cancelAnimationFrame(previewFrame);
    previewFrame = 0;
    view.setAttribute("transform", `translate(${t.x / base()} ${t.y / base()}) scale(${t.k * ax} ${t.k * ay})`);
    for (const l of layers()) l.style.transform = "";
    settled = { k: t.k, x: t.x, y: t.y, ax, ay };
    behaviour.scaleExtent([lowestZoom(), MAX_ZOOM]);
  };
  const paint = (): void => {
    if (previewFrame === 0) previewFrame = requestAnimationFrame(preview);
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(schedule, 120);
    saveHashSoon();
  };
  const clampAspect = (): void => {
    const ratio = Math.min(ASPECT[1], Math.max(ASPECT[0], ay / ax));
    ay = ax * ratio;
  };
  /** Stretches one axis by `ratio` about a screen point. */
  const stretch = (axis: "time" | "width", ratio: number, px: number, py: number): void => {
    if (axis === "time") {
      const before = ay;
      ay *= ratio;
      clampAspect();
      const r = ay / before;
      t = zoomIdentity.translate(t.x, py - r * (py - t.y)).scale(t.k);
    } else {
      const before = ax;
      ax *= ratio;
      const ratioNow = ay / ax;
      if (ratioNow < ASPECT[0] || ratioNow > ASPECT[1]) ax = ay / Math.min(ASPECT[1], Math.max(ASPECT[0], ratioNow));
      const r = ax / before;
      t = zoomIdentity.translate(px - r * (px - t.x), t.y).scale(t.k);
    }
    select(frame).property("__zoom", t);
    paint();
  };
  const behaviour = zoom<HTMLDivElement, unknown>()
    .scaleExtent([0.05, MAX_ZOOM])
    // Shift and Alt with the wheel stretch time or width (handled below).
    .filter((e: Event) => {
      if (e instanceof WheelEvent && (e.shiftKey || e.altKey)) return false;
      return (!(e instanceof MouseEvent) || e.button === 0) && !(e instanceof MouseEvent && e.ctrlKey && e.type !== "wheel");
    })
    .on("zoom", (event: D3ZoomEvent<HTMLDivElement, unknown>) => {
      const next = event.transform;
      if (event.sourceEvent !== null) moved = true;
      // The faint labels behind the chart step aside while it moves.
      frame.classList.add("moving");
      window.clearTimeout(movingTimer);
      movingTimer = window.setTimeout(() => frame.classList.remove("moving"), 300);
      // In a stretch mode a user's pinch or wheel stretches one axis instead of zooming.
      if (mode !== "both" && event.sourceEvent !== null && next.k !== t.k) {
        const ratio = next.k / t.k;
        const px = (next.x - ratio * t.x) / (1 - ratio);
        const py = (next.y - ratio * t.y) / (1 - ratio);
        stretch(mode, ratio, px, py);
        return;
      }
      t = next;
      paint();
    });
  const selection = select(frame);
  selection.call(behaviour).on("dblclick.zoom", null);
  frame.addEventListener(
    "wheel",
    (e) => {
      if (!e.shiftKey && !e.altKey) return;
      e.preventDefault();
      const box = frame.getBoundingClientRect();
      const delta = e.deltaY === 0 ? e.deltaX : e.deltaY;
      stretch(e.shiftKey ? "time" : "width", 2 ** (-delta * 0.002), e.clientX - box.left, e.clientY - box.top);
    },
    { passive: false },
  );

  /** Moves the view to `target`, gliding over 600 ms unless motion is reduced. */
  let flight = 0;
  const glide = (target: ZoomTransform, toAx = ax, toAy = ay, then?: () => void): void => {
    moved = true;
    cancelAnimationFrame(flight);
    if (reduced) {
      ax = toAx;
      ay = toAy;
      selection.call(behaviour.transform, target);
      then?.();
      return;
    }
    const from = t;
    const [ax0, ay0] = [ax, ay];
    const start = performance.now();
    const ease = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
    const step = (now: number): void => {
      const u = ease(Math.min(1, (now - start) / 600));
      const k = from.k * (target.k / from.k) ** u;
      ax = ax0 * (toAx / ax0) ** u;
      ay = ay0 * (toAy / ay0) ** u;
      selection.call(behaviour.transform, zoomIdentity.translate(from.x + (target.x - from.x) * u, from.y + (target.y - from.y) * u).scale(k));
      if (u < 1) flight = requestAnimationFrame(step);
      else then?.();
    };
    flight = requestAnimationFrame(step);
  };

  /** Moves the view so drawing point (x, y) is at the middle of the free part, at zoom k. */
  const centred = (x: number, y: number, k: number, kx = ax, ky = ay): ZoomTransform => {
    const r = inset();
    const b = base();
    return zoomIdentity.translate(r.x + r.w / 2 - k * kx * b * x, r.y + r.h / 2 - k * ky * b * y).scale(k);
  };
  const centre = (x: number, y: number, k: number): void => {
    selection.call(behaviour.transform, centred(x, y, k));
  };
  /** The first view: the root at the top centre, from today down to the great-grandparents'
   * births. The parents and grandparents are named in the rows above the chart even when
   * their bars are off to the side. */
  const home = (): void => {
    const deeper = data.people.filter((p) => p.gen <= 3 && !(p.living && p.years === ""));
    if (deeper.length === 0) return fit();
    const lowest = Math.max(...deeper.map((p) => p.bottom), data.chartTop + 40);
    const r = inset();
    const k = Math.max(lowestZoom(), Math.min((r.h - HEADER - 8) / (base() * (lowest + 10 - data.chartTop)), MAX_ZOOM));
    const centreX = byId.get(data.root)?.x ?? data.width / 2;
    ax = 1;
    ay = 1;
    selection.call(behaviour.transform, zoomIdentity.translate(r.x + r.w / 2 - k * base() * centreX, r.y + HEADER + 6 - k * base() * data.chartTop).scale(k));
  };
  /** Everyone the filter shows, top to bottom and side to side, with a small margin. */
  const fit = (): void => {
    const r = inset();
    ax = 1;
    ay = 1;
    const v = fitAll(r, { w: data.width, h: data.height }, base(), phone() ? 8 : 16);
    behaviour.scaleExtent([Math.min(lowestZoom(), v.k), MAX_ZOOM]);
    selection.call(behaviour.transform, zoomIdentity.translate(v.x, v.y).scale(v.k));
  };

  // The address holds the view.
  let hashTimer = 0;
  const saveHashSoon = (): void => {
    window.clearTimeout(hashTimer);
    hashTimer = window.setTimeout(() => {
      const r = inset();
      const midX = dx(r.x + r.w / 2);
      const parts = [`x=${(midX / data.width).toFixed(4)}`, `y=${Math.round(yearAt(r.y + r.h / 2))}`, `z=${t.k.toFixed(2)}`, `lod=${LEVEL_NAMES[chosen]}`];
      if (ax !== 1 || ay !== 1) parts.push(`sx=${ax.toFixed(2)}`, `sy=${ay.toFixed(2)}`);
      if (focus !== null) parts.push(`p=${encodeURIComponent(focus)}`);
      if (highlighted !== null) parts.push(`e=${highlighted}`);
      parts.push(...filterToHash(filter), ...scopeToHash(scope));
      const hash = `#${parts.join("&")}`;
      if (location.hash !== hash) history.replaceState(null, "", hash);
    }, 300);
  };
  const applyHash = (): boolean => {
    const params = new URLSearchParams(location.hash.slice(1));
    const num = (k: string, lo: number, hi: number): number | undefined => {
      const v = Number(params.get(k));
      return params.has(k) && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined;
    };
    const lod = params.get("lod");
    const level = (Object.entries(LEVEL_NAMES).find(([, name]) => name === lod)?.[0] ?? "") as string;
    if (isLevel(Number(level))) chosen = Number(level) as Level;
    const z = num("z", 0.01, MAX_ZOOM);
    ax = num("sx", 0.05, 20) ?? 1;
    ay = num("sy", 0.05, 20) ?? 1;
    clampAspect();
    const wanted = filterFromHash(params);
    const wantedScope = scopeFromHash(params);
    if (!sameFilter(wanted, filter) || !sameScope(wantedScope, scope)) void applyFilter(wanted, wantedScope);
    const e = params.get("e");
    if (e !== null && data.eras.some((q) => q.key === e)) setHighlight(e, false);
    const p = params.get("p");
    const person = p === null ? undefined : byId.get(p);
    if (person !== undefined) {
      focus = person.id;
      centre(person.x, (person.top + person.bottom) / 2, z ?? 6);
      return true;
    }
    const x = num("x", 0, 1);
    const y = num("y", data.bottom, data.top);
    if (x === undefined || y === undefined || z === undefined) return false;
    centre(x * data.width, yOfYear(y), z);
    return true;
  };

  // Drawing what goes over the chart, once a frame at most.
  let pending = 0;
  const schedule = (): void => {
    if (pending === 0) pending = requestAnimationFrame(render);
  };

  const level = (): Level => {
    const col = data.column * base() * t.k * ax;
    const byZoom: Level = col >= 34 ? 3 : col >= 8 ? 2 : 1;
    return Math.max(chosen, byZoom) as Level;
  };

  const portraitImg = (p: WebPortrait, w: number, h: number): HTMLDivElement => {
    const box = cropBox(p);
    const scale = w / box.w;
    const wrap = el("div", "ll-face-img");
    const img = el("img", "");
    img.src = p.file;
    img.alt = "";
    img.style.width = `${p.width * scale}px`;
    img.style.height = `${p.height * scale}px`;
    img.style.left = `${-box.x * scale}px`;
    img.style.top = `${-box.y * scale}px`;
    wrap.style.width = `${w}px`;
    wrap.style.height = `${h}px`;
    wrap.append(img);
    return wrap;
  };

  const render = (): void => {
    pending = 0;
    settle();
    const lv = level();
    svg.dataset["lod"] = String(lv);
    // One drawing unit is base() pixels across the frame's width, whatever its height.
    svg.setAttribute("viewBox", `0 0 ${data.width} ${frameH / base()}`);
    svg.style.setProperty("--ll-px", String(base() * t.k));
    for (const b of document.querySelectorAll<HTMLButtonElement>("[data-level]")) {
      b.setAttribute("aria-pressed", String(Number(b.dataset["level"]) === chosen));
    }
    const r = inset();
    const W = frameW;
    const H = frameH;
    const parts: HTMLElement[] = [];
    const lines: string[] = [];
    const taken: Rect[] = [];
    // The floating buttons stay clear.
    const tools = document.querySelector(".ll-tools")?.getBoundingClientRect();
    const fr = frame.getBoundingClientRect();
    if (tools) taken.push({ x: tools.left - fr.left - 4, y: tools.top - fr.top - 4, w: tools.width + 8, h: tools.height + 8 });
    // Bars on screen, so pictures go beside them, not over them.
    const visible = data.people.filter((p) => {
      const x = sx(p.x);
      return x > -40 && x < W + 40 && sy(p.bottom) > 0 && sy(p.top) < H;
    });
    const bars: Rect[] = visible.map((p) => ({ x: sx(p.x) - 4, y: sy(p.top), w: 8, h: sy(p.bottom) - sy(p.top) }));
    const free = (rect: Rect, own: Rect | null): boolean =>
      rect.x >= r.x && rect.x + rect.w <= W && rect.y >= r.y && rect.y + rect.h <= r.y + r.h && !taken.some((q) => hits(q, rect)) && !bars.some((b) => b !== own && hits(b, rect));
    const place = (ax: number, ay: number, w: number, h: number, own: Rect | null): Rect | null => {
      for (const dy of [0, -0.7, 0.7, -1.4, 1.4, -2.2, 2.2]) {
        for (const dx of [10, -10 - w, 26, -26 - w]) {
          const rect = { x: ax + dx, y: ay - h / 2 + dy * h, w, h };
          if (free(rect, own)) return rect;
        }
      }
      return null;
    };

    // A name, level with the screen, beside its bar: at the bar's top, or pinned to the top of
    // the view while the bar runs on above it, or as far down the bar as there is room.
    const nameOf = (p: WebPerson): void => {
      const bx = sx(p.x);
      if (bx < r.x - 200 || bx > W) return;
      const bottom = sy(p.bottom);
      // A bar that ends above the view has nothing to pin to.
      if (bottom < r.y + 17 && !(p.living && p.years === "")) return;
      const top = Math.max(sy(p.top) + 2, r.y + 2);
      // The nearest generations may stack a little below a short bar (the living have none).
      const last = p.gen <= 2 ? Math.max(bottom - 16, top + 70) : bottom - 16;
      const words = p.name.replace(/\s*\(.*?\)\s*/g, " ").trim().split(/\s+/);
      const short = words.length > 2 ? `${words[0] ?? ""} ${words[words.length - 1] ?? ""}` : p.name;
      const detail = lv >= 3 ? p.detail : "";
      // The full name with years, the first and last name with years, then without them; beside
      // the bar on the right, else on the left, else as far right as the screen allows.
      const tries: [string, string][] = [[p.name, p.years], [short, p.years], [short, ""]];
      for (const [name, yrs] of p.name === short ? tries.filter((_, i) => i !== 1) : tries) {
        const yearsW = yrs === "" ? 0 : width(` ${yrs}`, 12, 500);
        const w = width(name, NAME_PX, 600) + yearsW + 4;
        const withDetail = detail === "" ? 0 : Math.min(width(detail, DETAIL_PX, 500), 420);
        const right = bx + 7 + Math.max(w, withDetail) <= W - 4;
        const x = right ? bx + 7 : bx - 7 - w >= r.x ? bx - 7 - w : yrs === "" ? Math.max(r.x, W - 4 - w) : -1;
        if (x < r.x) continue;
        for (let yy = top; yy < Math.max(top + 1, last); yy += 17) {
          const h = detail === "" ? 17 : 32;
          const rect = { x, y: yy, w: Math.max(w, withDetail), h };
          const ok = !taken.some((q) => hits(q, rect));
          const nameOnly = { x, y: yy, w, h: 17 };
          if (!ok && (detail === "" || taken.some((q) => hits(q, nameOnly)))) continue;
          const div = el("div", "ll-name");
          div.style.transform = `translate(${x}px, ${yy}px)`;
          div.dataset["id"] = p.id;
          div.append(el("span", "n", name));
          if (yrs !== "") div.append(el("span", "y", ` ${yrs}`));
          if (ok && detail !== "") {
            div.append(el("span", "d", detail));
            taken.push(rect);
          } else taken.push(nameOnly);
          if (name !== p.name || yrs !== p.years) div.title = p.years === "" ? p.name : `${p.name}, ${p.years}`;
          parts.push(div);
          return;
        }
      }
    };
    // The root, parents and grandparents are named first: while the chart's top is in view, in
    // rows above it (the root, then the parents, then the grandparents) with a leader to each
    // bar, as on the posters; further down, beside their bars like everyone else.
    const nearest = data.people.filter((q) => q.gen <= 2);
    const headTop = sy(data.chartTop);
    if (headTop - r.y > HEADER - 10) {
      let row = Math.max(r.y + 4, headTop - HEADER);
      for (const gen of [0, 1, 2]) {
        // Each name goes in the first row of its generation where it fits, under its bar.
        const rows: number[][] = [];
        for (const p of nearest.filter((q) => q.gen === gen).sort((a, b) => a.x - b.x)) {
          const w = width(p.name, NAME_PX, 600) + (p.years === "" ? 0 : width(` ${p.years}`, 12, 500)) + 4;
          const x = Math.min(Math.max(sx(p.x) - w / 2, r.x + 2), W - w - 2);
          let i = rows.findIndex((spans) => spans.every((e, j) => j % 2 === 1 || x > (spans[j + 1] ?? 0) + 10 || x + w + 10 < e));
          if (i < 0) {
            rows.push([]);
            i = rows.length - 1;
          }
          const yy = row + i * 17;
          if (yy + 17 > headTop - 2) continue;
          rows[i]?.push(x, x + w);
          const div = el("div", "ll-name");
          div.style.transform = `translate(${x}px, ${yy}px)`;
          div.dataset["id"] = p.id;
          div.title = p.years === "" ? p.name : `${p.name}, ${p.years}`;
          div.append(el("span", "n", p.name));
          if (p.years !== "") div.append(el("span", "y", ` ${p.years}`));
          parts.push(div);
          taken.push({ x, y: yy, w, h: 17 });
          const bx = sx(p.x);
          if (bx >= r.x && bx <= W) lines.push(`<path class="head" d="M${Math.min(Math.max(bx, x + 4), x + w - 4)} ${yy + 16} L${bx} ${Math.max(sy(p.top), headTop)}"/>`);
        }
        row += Math.max(1, rows.length) * 17;
      }
    } else {
      for (const p of visible.filter((q) => q.gen <= 2).sort((a, b) => a.gen - b.gen)) nameOf(p);
    }

    // Where the filter cuts a link: a dashed chip below the child's bar, "+214".
    let stubs = 0;
    const stubCap = lv >= 2 ? (phone() ? 8 : 20) : phone() ? 4 : 10;
    for (const c of [...cutList].sort((a, b) => b.beyond - a.beyond)) {
      if (stubs >= stubCap) break;
      const child = byId.get(c.child);
      if (!child || !visible.includes(child)) continue;
      // Small cut branches wait for a closer zoom.
      if (lv < 2 && c.beyond < 10) continue;
      const label = `+${c.beyond}`;
      const w = width(label, 12, 600) + 14;
      const at = place(sx(child.x) - w / 2 - 10, sy(child.bottom) + 14, w, 18, null);
      if (at === null) continue;
      taken.push(at);
      const b = el("button", "ll-stub", label);
      b.type = "button";
      b.dataset["cut"] = linkKey(c.child, c.role);
      b.title = cutText(c);
      b.style.transform = `translate(${at.x}px, ${at.y}px)`;
      parts.push(b);
      stubs++;
    }

    // Pictures grow as the reader zooms in, into the room around their bar: from the small
    // size up to 240 px wide or 60% of the screen's short side. Labels stay one size.
    const colPx = data.column * base() * t.k * ax;
    const yearPx = data.yearUnit * base() * t.k * ay;
    const maxW = Math.min(240, Math.min(W, H) * 0.6 * 0.75);
    const grow = (min: number, room: number): number => Math.round(Math.min(maxW, Math.max(min, room)));
    const faceW = grow(lv === 1 ? FACE_SMALL[0] : FACE_LARGE[0], Math.min(colPx * 4, yearPx * 30 * 0.75));
    const face: [number, number] = [faceW, Math.round((faceW * 4) / 3)];
    let faces = 0;
    for (const p of [...visible].filter((q) => q.portrait !== null).sort((a, b) => a.gen - b.gen)) {
      if (lv === 1 && faces >= 12) break;
      const pic = p.portrait;
      if (pic === null) continue;
      const adult = Math.min(p.from + 30, (p.from + p.to) / 2);
      const ax = sx(p.x);
      // Level with the adult years, but kept on the part of the bar in view, so a close zoom
      // on one life still shows its picture.
      const lo = Math.max(sy(p.top), r.y) + face[1] / 2;
      const hi = Math.min(sy(p.bottom), r.y + r.h) - face[1] / 2;
      if (sx(p.x) < r.x - 4 || sx(p.x) > W + 4 || Math.min(sy(p.bottom), r.y + r.h) < Math.max(sy(p.top), r.y)) continue;
      const ay = hi < lo ? (Math.max(sy(p.top), r.y) + Math.min(sy(p.bottom), r.y + r.h)) / 2 : Math.min(Math.max(sy(yOfYear(adult)), lo), hi);
      const own = bars[visible.indexOf(p)] ?? null;
      const at = place(ax, ay, face[0], face[1], own);
      if (at === null) continue;
      taken.push({ x: at.x - 3, y: at.y - 3, w: at.w + 6, h: at.h + 6 });
      const div = el("button", "ll-face");
      div.type = "button";
      div.dataset["id"] = p.id;
      div.setAttribute("aria-label", p.name);
      div.style.transform = `translate(${at.x}px, ${at.y}px)`;
      div.append(portraitImg(pic, face[0], face[1]));
      parts.push(div);
      lines.push(`<path d="M${ax} ${ay} L${at.x < ax ? at.x + at.w : at.x} ${at.y + at.h / 2}"/>`);
      faces++;
    }

    // Ships: the picture of the very ship, with when and who.
    for (const v of data.voyages) {
      const ax = sx(v.x);
      const ay = sy(v.y);
      if (ax < 0 || ax > W || ay < 0 || ay > H) continue;
      const title = `Sailed ${v.year}${v.ship === "" ? "" : ` · ${v.ship.replace(/^SS /, "")}`}`;
      const sub = lv >= 3 && v.route !== "" ? v.route : "";
      const textW = Math.max(width(title, 12, 600), width(sub, DETAIL_PX, 500)) + 8;
      const shipW = grow(SHIP[0], colPx * 3.5);
      const pic: [number, number] | null = v.picture !== null && (lv >= 2 || faces < 12) ? [shipW, Math.round(shipW * (SHIP[1] / SHIP[0]))] : null;
      if (pic === null && lv < 2) continue;
      const w = Math.max(pic?.[0] ?? 0, textW);
      const h = (pic?.[1] ?? 0) + 18 + (sub === "" ? 0 : 15);
      const at = place(ax, ay, w, h, null);
      if (at === null) continue;
      taken.push({ x: at.x - 3, y: at.y - 3, w: at.w + 6, h: at.h + 6 });
      const div = el("button", "ll-ship");
      div.type = "button";
      div.dataset["voyage"] = v.key;
      div.style.transform = `translate(${at.x}px, ${at.y}px)`;
      if (v.picture !== null && pic !== null) {
        const img = el("img", "");
        img.src = v.picture.file;
        img.alt = v.ship;
        img.style.width = `${pic[0]}px`;
        img.style.height = `${pic[1]}px`;
        div.append(img);
      }
      div.append(el("span", "ll-ship-title", title));
      if (sub !== "") div.append(el("span", "ll-ship-route", sub));
      parts.push(div);
      lines.push(`<path class="ship" d="M${ax} ${ay} L${at.x < ax ? at.x + at.w : at.x} ${at.y + Math.min(at.h / 2, 20)}"/>`);
    }

    // Family places and things: the farm, the church, the store, beside the bar in their year.
    if (lv >= 2) {
      for (const f of data.places) {
        const ax = sx(f.x);
        const ay = sy(f.y);
        if (ax < r.x || ax > W || ay < r.y || ay > r.y + r.h) continue;
        const title = f.title;
        const pw = grow(PLACE[0], colPx * 3.5);
        const ph = Math.round(pw * (PLACE[1] / PLACE[0]));
        const w = Math.max(pw, Math.min(width(title, 12, 600) + 6, 150));
        const h = ph + 18;
        const at = place(ax, ay, w, h, null);
        if (at === null) continue;
        taken.push({ x: at.x - 3, y: at.y - 3, w: at.w + 6, h: at.h + 6 });
        const div = el("button", "ll-ship ll-place");
        div.type = "button";
        div.dataset["place"] = f.key;
        div.style.transform = `translate(${at.x}px, ${at.y}px)`;
        const img = el("img", "");
        img.src = f.picture.file;
        img.alt = f.picture.title;
        img.style.width = `${pw}px`;
        img.style.height = `${ph}px`;
        div.append(img, el("span", "ll-ship-title", title));
        parts.push(div);
        lines.push(`<path d="M${ax} ${ay} L${at.x < ax ? at.x + Math.min(at.w, pw) : at.x} ${at.y + ph / 2}"/>`);
      }
    }

    // Land and service: the icon is on the bar; from People level, what the record says.
    if (lv >= 2) {
      for (const m of data.moments) {
        const ax0 = sx(m.x);
        const ay0 = sy(m.y);
        if (ax0 < r.x || ax0 > W || ay0 < r.y || ay0 > r.y + r.h) continue;
        const words = m.what === "" ? (m.kind === "land" ? "Land" : "Military service") : m.what;
        const text = `${words.length > 44 ? `${words.slice(0, 42).trimEnd()}…` : words}, ${m.bound === null ? "" : `${m.bound} `}${m.year}`;
        const w = width(text, 11.5, 500) + 6;
        const at = { x: ax0 + 9, y: ay0 - 8, w, h: 16 };
        if (at.x + w > W || taken.some((q) => hits(q, at))) continue;
        taken.push(at);
        const div = el("button", "ll-moment", text);
        div.type = "button";
        div.dataset["moment"] = m.key;
        div.title = words;
        div.style.transform = `translate(${at.x}px, ${at.y}px)`;
        parts.push(div);
      }
    }

    // A single event that is marked: a line across the people it reached, with its title.
    const marked = highlighted === null ? undefined : data.eras.find((q) => q.key === highlighted);
    if (marked !== undefined && marked.to - marked.from <= 1) {
      const ids = new Set(marked.people.map((q) => q.id));
      const xs = visible.filter((p) => ids.has(p.id)).map((p) => sx(p.x));
      const yy = sy(yOfYear(marked.from + 0.5));
      if (xs.length > 0 && yy > r.y && yy < r.y + r.h) {
        const x0 = Math.max(r.x, Math.min(...xs) - 12);
        const x1 = Math.min(W, Math.max(...xs) + 12);
        lines.push(`<path class="marker" d="M${x0} ${yy} H${x1}"/>`);
        const label = `${marked.from} · ${marked.title}`;
        const lw = width(label, 12, 600) + 8;
        const at = { x: Math.min(x0, W - lw - 4), y: yy - 20, w: lw, h: 17 };
        taken.push(at);
        const div = el("div", "ll-marker", label);
        div.dataset["era"] = marked.key;
        div.style.transform = `translate(${at.x}px, ${at.y}px)`;
        parts.push(div);
      }
    }

    // Each event's line gets one small label at its left end, over the bars.
    if (lv >= 2) {
      for (const e of data.eras) {
        if (e.kind !== "event" || e.x1 <= e.x0) continue;
        const yy = sy(yOfYear(e.from));
        const x0 = sx(e.x0);
        if (yy < r.y + 16 || yy > r.y + r.h - 4 || sx(e.x1) < r.x || x0 > W) continue;
        const text = `${e.short || e.title} ${e.from}`;
        const w = width(text, 11.5, 600) + 8;
        const rect = { x: Math.max(x0, r.x + 2), y: yy - 16, w, h: 15 };
        if (taken.some((q) => hits(q, rect))) continue;
        taken.push(rect);
        const div = el("button", "ll-ev", text);
        div.type = "button";
        div.dataset["era"] = e.key;
        div.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
        parts.push(div);
      }
    }

    // The rest of the names, within a budget: one a 140 by 28 px cell, and no more than 50 on a
    // computer or 18 on a phone, so no part of the chart reads as a block of text. Who gets
    // one: the person the reader chose, then the nearest generations, those with a portrait,
    // and those joined to their child by a record (proven or supported).
    {
      const budget = Math.min(phone() ? 16 : 36, Math.floor((r.w * r.h) / (160 * 32) / 3));
      const cells = new Set<string>();
      const cellOf = (p: WebPerson): string => `${Math.floor(sx(p.x) / 160)},${Math.floor(Math.max(sy(p.top), r.y) / 32)}`;
      for (const n of parts) {
        const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(n.style.transform);
        if (n.classList.contains("ll-name") && m) cells.add(`${Math.floor(Number(m[1]) / 160)},${Math.floor(Number(m[2]) / 32)}`);
      }
      let used = parts.filter((n) => n.classList.contains("ll-name")).length;
      // Family lines whose people cannot be named one by one at this zoom get one label each.
      if (colPx < 40) {
        for (const l of data.lines) {
          const members = visible.filter((q) => l.people.includes(q.id));
          if (members.length < 4) continue;
          const x0 = Math.max(sx(l.x0), r.x);
          const x1 = Math.min(sx(l.x1), W);
          const top = Math.max(Math.min(...members.map((q) => sy(q.top))), r.y);
          const bottom = Math.min(Math.max(...members.map((q) => sy(q.bottom))), r.y + r.h);
          const label = `${l.surname} line · ${l.people.length} people, ${l.from}–${l.to}`;
          const w = width(label, NAME_PX, 600) + 12;
          const cx = Math.min(Math.max((x0 + x1) / 2 - w / 2, r.x + 2), W - w - 2);
          for (const f of [0.5, 0.3, 0.7, 0.15, 0.85]) {
            const rect = { x: cx, y: top + (bottom - top) * f - 10, w, h: 20 };
            if (rect.y < r.y || rect.y + rect.h > r.y + r.h || taken.some((q) => hits(q, rect))) continue;
            const b = el("button", "ll-line-label", label);
            b.type = "button";
            b.dataset["line"] = l.key;
            b.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
            parts.push(b);
            taken.push({ x: rect.x - 6, y: rect.y - 6, w: rect.w + 12, h: rect.h + 12 });
            used++;
            for (const q of members) cells.add(cellOf(q));
            break;
          }
        }
      }
      const linked = new Set<string>();
      for (const q of data.people) {
        if (q.father && (q.father.label === "proven" || q.father.label === "supported")) linked.add(q.father.id);
        if (q.mother && (q.mother.label === "proven" || q.mother.label === "supported")) linked.add(q.mother.id);
      }
      const score = (q: WebPerson): number => (q.id === focus || tapped.has(q.id) ? -100 : 0) + q.gen * 2 - (q.portrait ? 3 : 0) - (linked.has(q.id) ? 1 : 0);
      const rest = visible.filter((q) => q.gen > 2 && (lv >= 2 || colPx >= 4)).sort((a, b) => score(a) - score(b) || b.to - b.from - (a.to - a.from));
      for (const p of rest) {
        if (used >= budget && p.id !== focus && !tapped.has(p.id)) break;
        const cell = cellOf(p);
        if (cells.has(cell) && p.id !== focus) continue;
        const before = parts.length;
        nameOf(p);
        if (parts.length > before) {
          used++;
          cells.add(cell);
        }
      }
    }

    over.replaceChildren(...parts, leaders);
    leaders.setAttribute("viewBox", `0 0 ${W} ${H}`);
    leaders.innerHTML = lines.join("");

    drawAxis(r);
    drawMini(r);
    // The list and the faint labels behind the chart follow a frame later, so no one frame
    // carries all the drawing.
    cancelAnimationFrame(laterFrame);
    laterFrame = requestAnimationFrame(() => {
      drawRail(r, visible);
      drawUnder(r, lv);
    });
  };
  let laterFrame = 0;

  // Behind the chart: each era band in view titled in faint letter-spaced capitals, pinned to
  // the visible part of the band and repeated across it; each family line's surname, faint and
  // large, down its columns. Neither ever covers a name: they sit under the drawing.
  const drawUnder = (r: Rect, lv: Level): void => {
    const W = frameW;
    const out: HTMLElement[] = [];
    const rows: [number, number][] = [];
    for (const e of data.eras) {
      if (e.kind !== "era" || e.x1 <= e.x0) continue;
      const top = sy(yOfYear(e.to + 1));
      const bottom = sy(yOfYear(e.from));
      const x0 = Math.max(sx(e.x0), r.x);
      const x1 = Math.min(sx(e.x1), W);
      const y0 = Math.max(top, r.y);
      const y1 = Math.min(bottom, r.y + r.h);
      if (y1 - y0 < 16 || x1 - x0 < 80) continue;
      // One small faint title at the band's left edge; overlapping bands stack theirs.
      let yy = y0 + 2;
      while (rows.some(([a, b]) => yy < b && yy + 14 > a)) yy += 15;
      if (yy + 14 > y1) continue;
      rows.push([yy, yy + 14]);
      const div = el("div", "ll-wm", `${e.title} ${e.from}–${e.to}`);
      div.style.transform = `translate(${x0 + 4}px, ${yy}px)`;
      out.push(div);
    }
    // The family lines in view, for the pinned header; a faint tint marks a line while lit.
    const shownLines: { l: WebLine; x: number; w: number }[] = [];
    for (const l of data.lines) {
      const x0 = Math.max(sx(l.x0), r.x);
      const x1 = Math.min(sx(l.x1), W);
      const top = Math.max(sy(yOfYear(l.to)), r.y);
      const bottom = Math.min(sy(yOfYear(l.from)), r.y + r.h);
      if (x1 - x0 < 24 || bottom - top < 60) continue;
      shownLines.push({ l, x: (x0 + x1) / 2, w: x1 - x0 });
      if (l.key !== lineOn) continue;
      const band = el("div", "ll-line-band on");
      band.style.cssText = `left:${x0}px;width:${x1 - x0}px;top:${top}px;height:${bottom - top}px`;
      out.push(band);
    }
    under?.replaceChildren(...out);
    void lv;
    // The pinned header: the lines in view at their place, widest first on a phone.
    if (heads) {
      const pick = phone() ? [...shownLines].sort((a, b) => b.w - a.w).slice(0, 3) : shownLines;
      const placed: [number, number][] = [];
      const items: HTMLElement[] = [];
      for (const { l, x } of pick.sort((a, b) => b.w - a.w)) {
        const w = width(l.surname, 12.5, 700) + 16;
        const left = Math.min(Math.max(x - w / 2, r.x), W - w);
        if (placed.some(([a, b]) => left < b + 4 && left + w > a - 4)) continue;
        placed.push([left, left + w]);
        const b = el("button", `ll-head${l.key === lineOn ? " on" : ""}`, l.surname);
        b.type = "button";
        b.dataset["line"] = l.key;
        b.style.left = `${left}px`;
        b.title = `The ${l.surname} line: ${l.people.length} ancestors over ${l.generations} generations`;
        items.push(b);
      }
      heads.replaceChildren(...items);
    }
  };

  // The pinned year axis: a label every so many years, at least 44 px apart.
  const drawAxis = (r: Rect): void => {
    if (!axis) return;
    const perYear = data.yearUnit * base() * t.k * ay;
    const step = [1, 2, 5, 10, 25, 50, 100, 200].find((s) => s * perYear >= 44) ?? 200;
    const lo = Math.max(yearAt(r.y + r.h), data.bottom - step);
    const hi = Math.min(data.top, yearAt(r.y));
    const top = axis.offsetTop;
    const out: HTMLElement[] = [];
    for (let yr = Math.ceil(lo / step) * step; yr <= hi; yr += step) {
      const tick = el("div", "ll-tick", String(yr));
      tick.style.transform = `translateY(${sy(yOfYear(yr)) - top}px)`;
      out.push(tick);
    }
    // The start and end of each era band in view, in the band's colour, where there is room.
    const tickYs = out.map((d) => Number(/translateY\((-?[\d.]+)px\)/.exec(d.style.transform)?.[1] ?? "NaN") + top);
    for (const e of data.eras) {
      if (e.kind !== "era") continue;
      for (const [yr, edge] of [[e.from, e.from], [e.to, e.to + 1]] as const) {
        const yy = sy(yOfYear(edge));
        if (yy < r.y + 8 || yy > r.y + r.h - 8) continue;
        if (tickYs.some((q) => Math.abs(q - yy) < 14)) continue;
        tickYs.push(yy);
        const tick = el("div", "ll-tick era-tick", String(yr));
        tick.style.transform = `translateY(${yy - top}px)`;
        tick.title = `${e.title} ${yr === e.from ? "begins" : "ends"}`;
        out.push(tick);
      }
    }
    axis.replaceChildren(...out);
  };

  // The world timeline: from the earliest ancestor to today, eras as labelled bars and single
  // events as labelled ticks, with a box for the years in view. A mark whose label has no room
  // is left out rather than shown bare. Tapping a mark goes there; dragging moves the chart.
  const miniParts: { era: WebEra; seg: HTMLButtonElement; label: HTMLSpanElement }[] = [];
  const miniWindow = el("div", "ll-mini-window");
  const miniTrack = el("div", "ll-mini-track");
  const miniSpan = (): number => data.top - data.bottom;
  // The timeline gives recent centuries more room than old ones: a year's place is the square
  // of its share of the span, so the family's busiest years are not crowded into a corner.
  const miniAt = (year: number): number => ((Math.min(Math.max(year, data.bottom), data.top) - data.bottom) / miniSpan()) ** 2;
  const miniYear = (f: number): number => data.bottom + Math.sqrt(Math.min(1, Math.max(0, f))) * miniSpan();
  const buildMini = (): void => {
    if (!mini) return;
    for (const e of data.eras) {
      const seg = el("button", `ll-mini-seg ${e.kind === "era" && e.to > e.from ? "bar" : "tick"}`);
      seg.type = "button";
      seg.dataset["era"] = e.key;
      seg.title = `${e.title}, ${e.from === e.to ? e.from : `${e.from}–${e.to}`}`;
      seg.setAttribute("aria-label", seg.title);
      const label = el("span", "ll-mini-label", e.short === "" ? e.title : e.short);
      label.dataset["era"] = e.key;
      miniParts.push({ era: e, seg, label });
    }
    const legend = el("div", "ll-mini-legend");
    legend.innerHTML = '<span><i class="k-bar"></i>era</span><span><i class="k-tick"></i>event</span><span><i class="k-box"></i>in view</span>';
    miniTrack.replaceChildren(miniWindow, ...miniParts.flatMap((m) => [m.seg, m.label]));
    mini.replaceChildren(miniTrack, legend);
    const go = (clientX: number, clientY: number): void => {
      const box = miniTrack.getBoundingClientRect();
      const f = phone() ? (clientX - box.left) / box.width : 1 - (clientY - box.top) / box.height;
      const year = miniYear(f);
      const r = inset();
      centre(dx(r.x + r.w / 2), yOfYear(year), t.k);
    };
    let down: { x: number; y: number } | null = null;
    miniTrack.addEventListener("pointerdown", (e) => {
      down = { x: e.clientX, y: e.clientY };
    });
    miniTrack.addEventListener("pointermove", (e) => {
      if (down === null) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return;
      miniTrack.setPointerCapture(e.pointerId);
      go(e.clientX, e.clientY);
    });
    miniTrack.addEventListener("pointerup", (e) => {
      // A tap on the track (not on a mark) goes to that year.
      if (down !== null && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && (e.target as Element).closest("[data-era]") === null) go(e.clientX, e.clientY);
      down = null;
    });
  };
  const drawMini = (r: Rect): void => {
    if (!mini) return;
    const horizontal = phone();
    const length = horizontal ? miniTrack.clientWidth : miniTrack.clientHeight;
    const pos = (year: number): number => miniAt(year) * length;
    // Labels go in two rows (columns on a phone); a mark whose label fits nowhere is hidden.
    const ends = [-Infinity, -Infinity];
    const sorted = [...miniParts].sort((a, b) => a.era.from - b.era.from || b.era.to - a.era.to);
    // Eras first so the big ones always get a label, then events where room is left.
    const order = [...sorted.filter((m) => m.seg.classList.contains("bar")), ...sorted.filter((m) => m.seg.classList.contains("tick"))].sort(
      (a, b) => Number(b.seg.classList.contains("bar")) - Number(a.seg.classList.contains("bar")) || b.era.people.length - a.era.people.length,
    );
    const used: [number, number, number][] = [];
    for (const m of order) {
      const a = pos(m.era.from);
      const len = Math.max(pos(m.era.to + 1) - a, 0);
      const text = m.label.textContent ?? "";
      const size = horizontal ? width(text, 11, 600) : 13;
      const want = horizontal ? Math.min(Math.max(a + len / 2 - size / 2, 0), length - size) : length - a - len / 2 - 7;
      let row = -1;
      for (const rr of horizontal ? [0, 1] : [0]) {
        const clash = used.some(([u0, u1, ur]) => ur === rr && want < u1 + 6 && want + size > u0 - 6);
        if (!clash) {
          row = rr;
          break;
        }
      }
      if (row < 0) {
        m.seg.style.display = "none";
        m.label.style.display = "none";
        continue;
      }
      used.push([want, want + size, row]);
      void ends;
      if (horizontal) {
        m.seg.style.cssText = m.seg.classList.contains("bar") ? `left:${a}px;width:${Math.max(len, 6)}px;top:3px;height:8px` : `left:${a + len / 2 - 1}px;width:2px;top:0;height:14px`;
        m.label.style.cssText = `left:${want}px;top:${15 + row * 13}px`;
      } else {
        m.seg.style.cssText = m.seg.classList.contains("bar") ? `bottom:${a}px;height:${Math.max(len, 6)}px;left:3px;width:8px` : `bottom:${a + len / 2 - 1}px;height:2px;left:0;width:14px`;
        m.label.style.cssText = `top:${want}px;left:${16 + row * 0}px;max-width:70px;overflow:hidden;text-overflow:ellipsis`;
        if (row === 1) m.label.style.left = "16px";
      }
    }
    const lo = Math.max(data.bottom, yearAt(r.y + r.h));
    const hi = Math.min(data.top, yearAt(r.y));
    const a = pos(lo);
    const b = Math.max(pos(hi), a + 4);
    miniWindow.style.cssText = horizontal ? `left:${a}px;width:${b - a}px;top:0;bottom:0` : `bottom:${a}px;height:${b - a}px;left:0;right:0`;
  };

  // What was happening: the eras and events in the years in view that reached someone in view.
  // Newest first, like the chart. On a computer each card sits level with its years, pushed
  // apart where they crowd, with a thin line to the axis and a bracket there for its span; the
  // cards that do not fit fold into a "+N more" chip, keeping those that reached most people.
  const railLines = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  railLines.setAttribute("class", "ll-rail-lines");
  const drawRail = (r: Rect, visible: WebPerson[]): void => {
    if (!railList || !rail) return;
    const lo = yearAt(r.y + r.h);
    const hi = yearAt(r.y);
    const ids = new Set(visible.map((p) => p.id));
    const shown = data.eras
      .filter((e) => e.to >= lo && e.from <= hi && e.people.some((q) => ids.has(q.id)))
      .sort((a, b) => b.to - a.to || b.from - a.from);
    const card = (e: WebEra): HTMLLIElement => {
      const li = el("li", e.key === highlighted ? "on" : "");
      const b = el("button", "");
      b.type = "button";
      b.dataset["era"] = e.key;
      b.append(el("span", "yrs", e.from === e.to ? String(e.from) : `${e.from}–${e.to}`), el("span", "t", e.title));
      if (e.note !== "") b.append(el("span", "note", e.note));
      const link = whoWasThere(e, ids);
      if (link !== "") b.append(el("span", "who", link));
      li.append(b);
      return li;
    };
    const aligned = !phone() && !rail.classList.contains("closed") && !rail.classList.contains("list");
    rail.classList.toggle("aligned", aligned);
    if (!aligned) {
      const items = shown.map(card);
      if (items.length === 0) items.push(el("li", "none", "Nothing from the history list in these years."));
      railList.replaceChildren(...items);
      return;
    }
    const top0 = railList.getBoundingClientRect().top - frame.getBoundingClientRect().top;
    const height = railList.clientHeight;
    const want = (e: WebEra): number => sy(yOfYear((Math.min(e.to, hi) + Math.max(e.from, lo)) / 2)) - top0;
    const items = shown.map((e) => ({ e, li: card(e), y: want(e), h: 0, reach: e.people.filter((q) => ids.has(q.id)).length }));
    railList.replaceChildren(...items.map((i) => i.li));
    for (const i of items) i.h = i.li.offsetHeight;
    // Keep the most relevant until the column is full.
    const byReach = [...items].sort((a, b) => b.reach - a.reach);
    const kept: typeof items = [];
    let used = 0;
    for (const i of byReach) {
      if (used + i.h + 6 > height - 30) continue;
      kept.push(i);
      used += i.h + 6;
    }
    kept.sort((a, b) => a.y - b.y);
    // Push apart downwards, then pull back up from the bottom edge.
    let next = 0;
    for (const i of kept) {
      i.y = Math.max(i.y - i.h / 2, next);
      next = i.y + i.h + 6;
    }
    let limit = height - (kept.length < items.length ? 34 : 4);
    for (const i of [...kept].reverse()) {
      i.y = Math.min(i.y, limit - i.h);
      limit = i.y - 6;
    }
    const lines: string[] = [];
    for (const i of kept) {
      i.li.style.cssText = `position:absolute;left:0;right:0;top:${i.y}px`;
      const yy = want(i.e);
      lines.push(`<path d="M0 ${yy + top0} C10 ${yy + top0} 6 ${i.y + 14 + top0} 14 ${i.y + 14 + top0}"/>`);
      const a = sy(yOfYear(Math.min(i.e.to + 1, hi))) - top0;
      const z = sy(yOfYear(Math.max(i.e.from, lo))) - top0;
      lines.push(`<path class="span" d="M3 ${a + top0} V${z + top0}"/>`);
    }
    const dropped = items.filter((i) => !kept.includes(i));
    for (const i of dropped) i.li.remove();
    if (dropped.length > 0) {
      const chip = el("li", "more");
      const b = el("button", "", `+${dropped.length} more`);
      b.type = "button";
      b.title = dropped.map((i) => i.e.title).join(", ");
      b.addEventListener("click", () => {
        rail.classList.add("list");
        schedule();
      });
      chip.append(b);
      chip.style.cssText = `position:absolute;left:0;bottom:2px`;
      railList.append(chip);
    }
    if (items.length === 0) railList.append(el("li", "none", "Nothing from the history list in these years."));
    railLines.setAttribute("viewBox", `0 0 16 ${frameH}`);
    railLines.innerHTML = lines.join("");
    if (railLines.parentElement !== rail) rail.append(railLines);
  };

  /** Marks an era, event or family line: its band pulses then holds, the people it reached
   * glow and the rest dim, until a tap elsewhere or Esc. */
  const setHighlight = (key: string | null, pulse: boolean): void => {
    highlighted = key;
    lineOn = null;
    markPeople(key === null ? null : new Set(data.eras.find((q) => q.key === key)?.people.map((q) => q.id) ?? []));
    for (const e of svg.querySelectorAll<SVGElement>("[data-era]")) {
      const on = e.dataset["era"] === key;
      e.classList.toggle("hl", on);
      e.classList.remove("pulse");
      if (on && pulse && !reduced) {
        void e.getBoundingClientRect();
        e.classList.add("pulse");
      }
    }
    for (const m of miniParts) m.seg.classList.toggle("hl", m.era.key === key);
    saveHashSoon();
    schedule();
  };
  const markPeople = (ids: Set<string> | null): void => {
    svg.classList.toggle("era-focus", ids !== null);
    for (const a of svg.querySelectorAll<SVGElement>(".person")) a.classList.toggle("reached", ids?.has(a.dataset["id"] ?? "") === true);
  };
  const clearHighlight = (): void => {
    if (highlighted === null && lineOn === null) return;
    setHighlight(null, false);
  };
  /** Glides to an era or event: all of it in view, its years top to bottom and everyone it
   * reached side to side, with a little room round it; then marks it. A one-year event on one
   * person opens a readable stretch around them, not the deepest zoom. */
  const flyToEra = (e: WebEra): void => {
    const xs = e.people.map((q) => byId.get(q.id)?.x).filter((x): x is number => x !== undefined);
    const half = data.column / 2;
    const [x0, x1] = xs.length > 0 ? [Math.min(...xs) - half, Math.max(...xs) + half] : e.x1 > e.x0 ? [e.x0, e.x1] : [dx(inset().x), dx(inset().x + inset().w)];
    const box = { x0, x1, y0: yOfYear(e.to + 1), y1: yOfYear(e.from) };
    const v = frameBox(inset(), box, base(), ax, ay, { w: data.column * 6, h: data.yearUnit * 12 }, phone() ? 0.04 : 0.06, lowestZoom());
    glide(zoomIdentity.translate(v.x, v.y).scale(v.k), ax, ay, () => setHighlight(e.key, true));
  };
  const flyToLine = (l: WebLine): void => {
    const r = inset();
    const k = Math.min(MAX_ZOOM, Math.max(lowestZoom(), Math.min((r.w * 0.9) / (base() * (l.x1 - l.x0) * ax), (r.h * 0.9) / (base() * data.yearUnit * (l.to - l.from + 10) * ay))));
    glide(centred((l.x0 + l.x1) / 2, yOfYear((l.from + l.to) / 2), k), ax, ay, () => {
      setHighlight(null, false);
      lineOn = l.key;
      markPeople(new Set(l.people));
      schedule();
    });
  };

  /** "Ole and Kari Example were in Examplevik then": the family's link to an era or event,
   * from the people it reached (those in view when `ids` is given). */
  const whoWasThere = (e: WebEra, ids?: Set<string>): string => {
    const here = e.people.filter((q) => ids === undefined || ids.has(q.id));
    if (here.length === 0) return "";
    const byPlace = new Map<string, string[]>();
    for (const q of here) {
      const name = byId.get(q.id)?.name ?? "";
      const words = name.replace(/\s*\(.*?\)\s*/g, " ").replace(/\|.*?\|/g, "").trim().split(/\s+/);
      const short = words.length > 2 ? `${words[0] ?? ""} ${words[words.length - 1] ?? ""}` : words.join(" ");
      byPlace.set(q.place, [...(byPlace.get(q.place) ?? []), short]);
    }
    const where = (place: string): string => (/^(United States|Netherlands|United Kingdom)$/.test(place) ? `the ${place}` : place);
    const names = (list: string[]): string =>
      list.length === 1 ? (list[0] ?? "") : list.length === 2 ? `${list[0] ?? ""} and ${list[1] ?? ""}` : `${list[0] ?? ""}, ${list[1] ?? ""} and ${list.length - 2} more`;
    const groups = [...byPlace.entries()].sort((a, b) => b[1].length - a[1].length);
    const first = groups.slice(0, 2).map(([place, list]) => `${names(list)} ${list.length === 1 ? "was" : "were"} in ${where(place)}`);
    const more = groups.length > 2 ? `; others elsewhere` : "";
    return `${first.join("; ")}${more} then.`;
  };

  // Cards: a tap on anything says what it is, in plain words.
  const showCard = (content: HTMLElement[], x: number, y: number): void => {
    if (!card) return;
    const close = el("button", "ll-card-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.addEventListener("click", () => hideCard());
    card.replaceChildren(close, ...content);
    card.hidden = false;
    const w = card.offsetWidth;
    const h = card.offsetHeight;
    card.style.left = `${Math.min(Math.max(8, x + 12), frame.clientWidth - w - 8)}px`;
    card.style.top = `${Math.min(Math.max(8, y + 12), frame.clientHeight - h - 8)}px`;
  };
  const hideCard = (): void => {
    if (card) card.hidden = true;
    if (focus !== null) {
      focus = null;
      saveHashSoon();
    }
  };
  const copyLink = (): HTMLButtonElement => {
    const b = el("button", "ll-link", "Copy link to this view");
    b.type = "button";
    b.addEventListener("click", () => {
      void navigator.clipboard?.writeText(location.href).then(
        () => (b.textContent = "Link copied"),
        () => (b.textContent = location.href),
      );
    });
    return b;
  };
  const personCard = (p: WebPerson, x: number, y: number, note?: string): void => {
    focus = p.id;
    saveHashSoon();
    const parts: HTMLElement[] = [];
    if (note !== undefined) parts.push(el("p", "ll-card-note", note));
    if (p.portrait !== null) {
      // The face, cut as on the chart; a tap shows the whole picture.
      const b = el("button", "ll-card-face");
      b.type = "button";
      b.setAttribute("aria-label", `See the whole picture of ${p.name}`);
      b.append(portraitImg(p.portrait, 120, 160));
      b.addEventListener("click", () => photoBox(p));
      parts.push(b);
    }
    parts.push(el("h3", "", p.name));
    const line = [p.years, p.place].filter((s) => s !== "").join(", ");
    if (line !== "") parts.push(el("p", "", line));
    if (p.detail !== "") parts.push(el("p", "muted", p.detail));
    for (const a of p.again) {
      const b = el("button", "ll-go", `${a.rel === "father" ? "Father" : "Mother"}: ${a.name}, who is also an ancestor by another line, is drawn there. Show →`);
      b.type = "button";
      b.addEventListener("click", () => {
        const q = byId.get(a.id);
        if (q) {
          centre(q.x, (q.top + q.bottom) / 2, Math.max(t.k, 4));
          personCard(q, frame.clientWidth / 2, frame.clientHeight / 2);
        }
      });
      parts.push(b);
    }
    if (p.page !== "") {
      const a = el("a", "ll-open", `Open ${p.name.split(" ")[0] ?? ""}'s page →`);
      a.href = p.page;
      parts.push(a);
    }
    // Only this person's family: their ancestors, or the lines down from them.
    const only = el("div", "ll-only");
    for (const [rel, words] of [["anc", "Their ancestors"], ["desc", "Their descendants"], ["line", "Both"]] as const) {
      const on = scope !== null && scope.of === p.id && scope.rel === rel;
      const b = el("button", "", words);
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      b.addEventListener("click", () => {
        hideCard();
        void applyFilter(filter, on ? null : { of: p.id, rel });
      });
      only.append(b);
    }
    parts.push(el("p", "ll-only-label", "Show only"), only, copyLink());
    showCard(parts, x, y);
  };
  const LINK_WORDS: Record<string, string> = {
    proven: "a record names this parent",
    supported: "several records agree, though none names this parent outright",
    traditional: "family tradition or a published genealogy gives this parent; no record has been found",
    open: "this parent is not yet settled",
  };
  const voyageCard = (v: WebVoyage, x: number, y: number): void => {
    const parts: HTMLElement[] = [el("h3", "", `Sailed ${v.year}${v.ship === "" ? "" : ` on the ${v.ship.replace(/^SS /, "").replace(/\s*\(\d{4}\)$/, "")}`}`)];
    if (v.route !== "") parts.push(el("p", "", v.route));
    parts.push(el("p", "", v.names));
    if (v.note !== "") parts.push(el("p", "muted", v.note));
    if (v.picture !== null) {
      const img = el("img", "ll-card-img");
      img.src = v.picture.file;
      img.alt = v.ship;
      parts.push(img);
      const credit = el("a", "muted", v.picture.credit);
      credit.href = v.picture.link;
      parts.push(credit);
    } else if (v.ship !== "") parts.push(el("p", "muted", "No picture of this ship has been found."));
    parts.push(el("p", "muted", "The bar's colour changes at the voyage, from the old country's to the new one's."));
    showCard(parts, x, y);
  };
  const placeCard = (f: WebPlace, x: number, y: number): void => {
    const who = byId.get(f.person);
    const img = el("img", "ll-card-img");
    img.src = f.picture.file;
    img.alt = f.picture.title;
    const credit = el("a", "muted", f.picture.credit);
    credit.href = f.picture.link;
    const parts: HTMLElement[] = [el("h3", "", f.title), el("p", "", f.note), img, el("p", "muted", f.picture.title), credit];
    if (who !== undefined && who.page !== "") {
      const a = el("a", "ll-open", `Open ${who.name.split(" ")[0] ?? ""}'s page →`);
      a.href = who.page;
      parts.push(a);
    }
    showCard(parts, x, y);
  };
  const eraCard = (e: WebEra, x: number, y: number): void => {
    // Who it reached and why: alive then and living in one of its places.
    const places = [...new Set(e.people.map((q) => q.place))];
    const list = e.people.map((q) => byId.get(q.id)?.name ?? "").filter((x) => x !== "");
    const shown = list.slice(0, 8).join(", ") + (list.length > 8 ? ` and ${list.length - 8} more` : "");
    const why = `Reached ${e.people.length} ${e.people.length === 1 ? "ancestor" : "ancestors"} living in ${places.slice(0, 3).join(", ")}${places.length > 3 ? " and elsewhere" : ""} ${e.from === e.to ? `in ${e.from}` : `between ${e.from} and ${e.to}`}: ${shown}.`;
    const parts: HTMLElement[] = [el("h3", "", e.title), el("p", "", e.from === e.to ? String(e.from) : `${e.from} to ${e.to}`), el("p", "", e.note), el("p", "ll-card-note", why)];
    if (e.kind === "era") parts.push(el("p", "muted", "The faint tint behind the bars covers the ancestors it reached."));
    const go = el("button", "ll-go", "Show it on the chart →");
    go.type = "button";
    go.addEventListener("click", () => {
      hideCard();
      flyToEra(e);
    });
    parts.push(go, copyLink());
    showCard(parts, x, y);
  };
  // The evidence filter. The page is drawn at the default; the whole tree is fetched when needed
  // and the chart redrawn from it, the people who stay sliding to their new places.
  let filter: Filter = DEFAULT_FILTER;
  let drawnFilter: Filter = DEFAULT_FILTER;
  // One person's family (their ancestors, descendants or both), within what the filter shows.
  let scope: Scope | null = null;
  let drawnScope: Scope | null = null;
  /** Who the chart shows for a filter: the filter's people, narrowed to the chosen family. */
  const showing = (all: Lifelines, f: Filter, s: Scope | null): Set<string> => narrow(all.people, all.root, shownBy(all.root, all.people, f), s);
  let cutList: Cut[] = [];
  let whole: Promise<{ style: Style; lifelines: Lifelines } | null> | null = null;
  const loadWhole = (): Promise<{ style: Style; lifelines: Lifelines } | null> =>
    (whole ??= fetch("lifelines-data.json")
      .then((r) => (r.ok ? (r.json() as Promise<{ style: Style; lifelines: Lifelines }>) : null))
      .catch(() => null));
  let names = new Map<string, string>();
  const cutText = (c: Cut): string =>
    `${c.beyond} ${c.beyond === 1 ? "ancestor" : "ancestors"} beyond ${c.label === "open" ? "an" : "a"} ${c.label} link (${c.role === "f" ? "Father" : "Mother"}: ${names.get(c.parent) ?? "someone"})`;
  const filterName = (f: Filter): string => {
    const preset = PRESETS.find((q) => q.kept.length === f.kept.length && q.kept.every((l) => f.kept.includes(l)));
    const base = preset?.name ?? "Custom";
    const extra = f.allow === null ? " + all" : f.allow > 0 ? ` + ${f.allow}` : "";
    return `${base}${extra}${f.links.length > 0 ? " ✎" : ""}`;
  };
  const applyFilter = async (next: Filter, nextScope: Scope | null = scope): Promise<void> => {
    const got = await loadWhole();
    if (got === null) return;
    const all = got.lifelines;
    if (names.size === 0) names = new Map(all.people.map((q) => [q.id, q.name]));
    const byFilter = shownBy(all.root, all.people, next);
    const shown = narrow(all.people, all.root, byFilter, nextScope);
    // The choice holds only while the filter shows the person; it is kept for the address.
    const active = nextScope !== null && byFilter.has(nextScope.of) ? nextScope : null;
    const newScope = !sameScope(nextScope, scope);
    filter = next;
    scope = nextScope;
    // A stub marks a link the evidence filter cuts, not the edge of the chosen family.
    const family = active === null ? null : narrow(all.people, all.root, new Set(all.people.map((q) => q.id)), active);
    cutList = cuts(all.people, shown).filter((c) => family === null || family.has(c.parent));
    const btn = document.querySelector<HTMLButtonElement>("[data-filter]");
    if (btn) btn.textContent = `${filterName(next)} ▾`;
    showChip(all, nextScope, active !== null);
    if (!sameFilter(next, drawnFilter) || !sameScope(active, drawnScope)) {
      drawnFilter = next;
      drawnScope = active;
      const W = frame.clientWidth;
      const H = frame.clientHeight;
      const before = new Map(data.people.map((q) => [q.id, sx(q.x)]));
      const rootX = byId.get(data.root);
      const keepX = rootX === undefined ? W / 2 : sx(rootX.x);
      const midYear = yearAt(H / 2);
      const pxScale = t.k * base();
      const drawRoot = scopeRoot(all.root, active);
      let tree = filtered(all, shown);
      if (drawRoot !== all.root) {
        // Drawn from the chosen person: generations count from them.
        const gens = generationsFrom(tree.people, drawRoot);
        tree = { ...tree, root: drawRoot, people: tree.people.map((q) => ({ ...q, generation: gens.get(q.id) ?? q.generation })) };
      }
      const d = draw(tree, got.style, svg.getAttributeNames().map((a) => `${a}="${svg.getAttribute(a) ?? ""}"`).join(" "));
      const box = document.createElement("div");
      box.innerHTML = d.svg;
      const fresh = box.querySelector<SVGSVGElement>("svg");
      const freshView = fresh?.querySelector<SVGGElement>("g.viewport");
      if (!fresh || !freshView || !d.web) return;
      svg.replaceWith(fresh);
      svg = fresh;
      view = freshView;
      data = d.web;
      byId = new Map(data.people.map((q) => [q.id, q]));
      const k = pxScale / base();
      const root = byId.get(data.root);
      t = zoomIdentity.translate(keepX - k * ax * base() * (root?.x ?? data.width / 2), H / 2 - k * ay * base() * yOfYear(midYear)).scale(k);
      select(frame).property("__zoom", t);
      for (const l of layers()) l.style.transform = "";
      view.setAttribute("transform", `translate(${t.x / base()} ${t.y / base()}) scale(${t.k * ax} ${t.k * ay})`);
      settled = { k: t.k, x: t.x, y: t.y, ax, ay };
      // Each person who stays slides from where they were; newcomers fade in.
      const unit = t.k * ax * base();
      for (const a of svg.querySelectorAll<SVGElement>(".person[data-id]")) {
        const was = before.get(a.dataset["id"] ?? "");
        const p = byId.get(a.dataset["id"] ?? "");
        if (reduced || p === undefined) continue;
        if (was === undefined) {
          a.style.opacity = "0";
        } else {
          const shift = (was - sx(p.x)) / unit;
          if (Math.abs(shift) < 0.01) continue;
          a.style.transition = "none";
          a.style.transform = `translate(${shift}px, 0)`;
        }
      }
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          for (const a of svg.querySelectorAll<SVGElement>(".person[data-id]")) {
            a.style.transition = "transform .45s ease, opacity .45s ease";
            a.style.transform = "";
            a.style.opacity = "";
          }
          // Once they have arrived, drop the styles: a bar left with a transition keeps its own
          // compositing node, and hundreds of them made every later frame take seconds.
          window.setTimeout(() => {
            for (const a of svg.querySelectorAll<SVGElement>(".person[style]")) a.removeAttribute("style");
          }, 500);
        }),
      );
      const count = document.querySelector("#ll-title span");
      if (count) count.textContent = `${data.people.length} ${data.people.length === 1 ? "life" : "lives"}`;
      buildMini();
      if (newScope) moved = false;
      if (!moved) fit();
    }
    if (filterBox?.open) fillFilterBox();
    schedule();
    saveHashSoon();
  };

  const filterBox = document.querySelector<HTMLDialogElement>(".ll-filter");

  // The chip under the top bar while one person's family is chosen.
  const chip = document.querySelector<HTMLDivElement>(".ll-scope");
  const showChip = (all: Lifelines, s: Scope | null, active: boolean): void => {
    if (!chip) return;
    chip.hidden = s === null;
    const text = chip.querySelector("span");
    if (s === null || !text) return;
    const name = names.get(s.of) ?? "someone";
    text.textContent = active ? `Showing ${scopeWords(s, name)}` : `${name} is hidden by this filter; showing everyone it shows`;
    chip.title = active ? `${showing(all, filter, s).size} lives` : "";
  };
  chip?.querySelector("[data-scope-clear]")?.addEventListener("click", () => void applyFilter(filter, null));

  // The person picker in the filter box: type a name, choose ancestors, descendants or both.
  const REL_HINT: Record<Rel, string> = {
    anc: "The person and everyone above them.",
    desc: "The person and the lines from them down to the start of the chart.",
    line: "Both: everyone above them and the lines down from them.",
  };
  let pickRel: Rel = "desc";
  const family = filterBox?.querySelector<HTMLFieldSetElement>(".ll-family");
  const who = family?.querySelector<HTMLInputElement>(".ll-who");
  const whoList = family?.querySelector<HTMLUListElement>(".ll-who-list");
  const relButtons = [...(family?.querySelectorAll<HTMLButtonElement>("[data-rel]") ?? [])];
  const yearsOf = (q: Lifelines["people"][number]): string => {
    const y = (e: typeof q.born): string => (e === null ? "" : e.low === e.high ? String(e.low) : `c. ${Math.round((e.low + e.high) / 2)}`);
    const b = y(q.born);
    const d = y(q.died);
    return b === "" && d === "" ? "" : `${b}–${d}`;
  };
  const fillFamily = (all: Lifelines): void => {
    if (!family || !who || !whoList) return;
    if (scope !== null) pickRel = scope.rel;
    for (const b of relButtons) b.setAttribute("aria-pressed", String(b.dataset["rel"] === pickRel));
    const hint = family.querySelector(".ll-rel-hint");
    if (hint) hint.textContent = REL_HINT[pickRel];
    const clear = family.querySelector<HTMLButtonElement>("[data-scope-clear]");
    if (clear) clear.hidden = scope === null;
    if (scope !== null && document.activeElement !== who) who.value = names.get(scope.of) ?? "";
    whoList.replaceChildren();
    const q = who.value.trim().toLowerCase();
    if (q === "" || (scope !== null && who.value === names.get(scope.of))) return;
    // Everyone the evidence filter shows, best matches first: names that start with the words.
    const words = q.split(/\s+/);
    const shown = shownBy(all.root, all.people, filter);
    const hits = all.people
      .filter((p) => shown.has(p.id) && !p.living)
      .map((p) => ({ p, name: p.name.toLowerCase() }))
      .filter(({ name }) => words.every((w) => name.includes(w)))
      .sort((a, b) => Number(!b.name.startsWith(words[0] ?? "")) - Number(!a.name.startsWith(words[0] ?? "")) || a.p.generation - b.p.generation)
      .slice(0, 8);
    if (hits.length === 0) whoList.append(el("li", "muted", "No one by that name among the people shown."));
    for (const { p } of hits) {
      const li = el("li", "");
      const b = el("button", "", p.name);
      b.type = "button";
      const yrs = yearsOf(p);
      if (yrs !== "") b.append(el("span", "count", yrs));
      b.addEventListener("click", () => {
        who.value = p.name;
        void applyFilter(filter, { of: p.id, rel: pickRel });
      });
      li.append(b);
      whoList.append(li);
    }
  };
  who?.addEventListener("input", () => void loadWhole().then((got) => got !== null && fillFamily(got.lifelines)));
  who?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    whoList?.querySelector<HTMLButtonElement>("button")?.click();
  });
  for (const b of relButtons)
    b.addEventListener("click", () => {
      const rel = b.dataset["rel"];
      if (rel !== "anc" && rel !== "desc" && rel !== "line") return;
      pickRel = rel;
      if (scope !== null) void applyFilter(filter, { ...scope, rel });
      else void loadWhole().then((got) => got !== null && fillFamily(got.lifelines));
    });
  family?.querySelector("[data-scope-clear]")?.addEventListener("click", () => {
    if (who) who.value = "";
    void applyFilter(filter, null);
  });
  const fillFilterBox = (): void => {
    if (!filterBox) return;
    void loadWhole().then((got) => {
      if (got === null) return;
      const all = got.lifelines;
      fillFamily(all);
      const count = (f: Filter): number => showing(all, f, scope).size;
      const used = labelsUsed(all.people);
      const now = count(filter);
      // What a change would do to the people shown: "+59", "−59" or "no change".
      const change = (f: Filter): string => {
        const d = count(f) - now;
        return d === 0 ? "no change" : d > 0 ? `+${d}` : `−${-d}`;
      };
      const presets = filterBox.querySelector(".ll-presets");
      const labels = filterBox.querySelector(".ll-labels");
      const allow = filterBox.querySelector(".ll-allow");
      const list = filterBox.querySelector(".ll-cut-list");
      if (!presets || !labels || !allow || !list) return;
      presets.replaceChildren(
        ...PRESETS.map((q) => {
          const b = el("button", "", `${q.name} · ${count({ ...filter, kept: q.kept })}`);
          b.type = "button";
          b.setAttribute("aria-pressed", String(q.kept.length === filter.kept.length && q.kept.every((l) => filter.kept.includes(l))));
          b.addEventListener("click", () => void applyFilter({ ...filter, kept: q.kept }));
          return b;
        }),
      );
      labels.replaceChildren(
        ...used.map((l) => {
          const on = filter.kept.includes(l);
          const next = on ? filter.kept.filter((q) => q !== l) : [...filter.kept, l];
          const row = el("label", "");
          const box = el("input", "");
          box.type = "checkbox";
          box.checked = on;
          box.addEventListener("change", () => void applyFilter({ ...filter, kept: next }));
          const links = all.people.filter((q) => q.father?.label === l).length + all.people.filter((q) => q.mother?.label === l).length;
          const delta = el("span", "count", change({ ...filter, kept: next }));
          delta.title = `${on ? "Unticking" : "Ticking"} it would show ${count({ ...filter, kept: next })} people (now ${now})`;
          row.append(box, el("span", "", `${LABEL_NAMES[l]} (${links} links)`), delta);
          return row;
        }),
      );
      allow.replaceChildren(
        ...[0, 1, 2, 3, null].map((n) => {
          const row = el("label", "");
          const radio = el("input", "");
          radio.type = "radio";
          radio.name = "ll-allow";
          radio.checked = filter.allow === n;
          radio.addEventListener("change", () => void applyFilter({ ...filter, allow: n }));
          const delta = el("span", "count", filter.allow === n ? `${now} shown` : change({ ...filter, allow: n }));
          delta.title = `${count({ ...filter, allow: n })} people`;
          row.append(radio, el("span", "", n === null ? "All" : String(n)), delta);
          return row;
        }),
      );
      const top = [...cutList].sort((a, b) => b.beyond - a.beyond).slice(0, 8);
      const items: HTMLElement[] = [];
      if (filter.links.length > 0) {
        items.push(el("h3", "", "Links you allowed"));
        const ul = el("ul", "");
        for (const k of filter.links) {
          const [child = "", role = ""] = k.split(".");
          const li = el("li", "", `${names.get(child) ?? child}'s ${role === "f" ? "father" : "mother"} `);
          const b = el("button", "", "Remove");
          b.type = "button";
          b.addEventListener("click", () => void applyFilter({ ...filter, links: filter.links.filter((q) => q !== k) }));
          li.append(b);
          ul.append(li);
        }
        items.push(ul);
      }
      if (top.length > 0) {
        items.push(el("h3", "", "Biggest cut-off branches"));
        const ul = el("ul", "");
        for (const c of top) {
          const li = el("li", "", `+${c.beyond} beyond ${names.get(c.child) ?? c.child}'s ${c.label} link to ${c.role === "f" ? "father" : "mother"} ${names.get(c.parent) ?? ""} `);
          const b = el("button", "", "Allow this link");
          b.type = "button";
          b.addEventListener("click", () => void applyFilter({ ...filter, links: [...filter.links, linkKey(c.child, c.role)] }));
          li.append(b);
          ul.append(li);
        }
        items.push(ul);
      }
      list.replaceChildren(...items);
    });
  };
  document.querySelector("[data-filter]")?.addEventListener("click", () => {
    if (!filterBox) return;
    fillFilterBox();
    filterBox.showModal();
  });
  filterBox?.querySelector("[data-filter-close]")?.addEventListener("click", () => filterBox.close());
  const cutCard = (c: Cut, x: number, y: number): void => {
    const b = el("button", "ll-allow-link", "Allow this link");
    b.type = "button";
    b.addEventListener("click", () => {
      hideCard();
      void applyFilter({ ...filter, links: [...filter.links, linkKey(c.child, c.role)] });
    });
    const more = el("button", "ll-allow-link", "Change the filter");
    more.type = "button";
    more.addEventListener("click", () => {
      hideCard();
      fillFilterBox();
      filterBox?.showModal();
    });
    showCard([el("h3", "", `+${c.beyond} hidden`), el("p", "", `${cutText(c)}. The filter shows only ${filterName(filter)} links.`), b, more], x, y);
  };

  /** The whole picture, uncropped, over the chart. */
  const photoBox = (p: WebPerson): void => {
    const box = document.querySelector<HTMLDialogElement>(".ll-photo");
    if (!box || !p.portrait) return;
    const img = el("img", "");
    img.src = p.portrait.file;
    img.alt = p.name;
    const close = el("button", "ll-btn", "Close");
    close.type = "button";
    close.addEventListener("click", () => box.close());
    const parts: HTMLElement[] = [img, el("p", "", `${p.name}${p.years === "" ? "" : `, ${p.years}`}`)];
    if (p.page !== "") {
      const a = el("a", "ll-open", `Where this picture comes from, on ${p.name.split(" ")[0] ?? ""}'s page →`);
      a.href = p.page;
      parts.push(a);
    }
    parts.push(close);
    box.replaceChildren(...parts);
    box.showModal();
  };
  const momentCard = (m: WebMoment, x: number, y: number): void => {
    const p = byId.get(m.person);
    const first = p?.name.split(" ")[0] ?? "";
    const what = m.what !== "" ? m.what : m.kind === "land" ? "Land" : "Military service";
    const when = m.bound === null ? String(m.year) : `${m.bound} ${m.year}`;
    const sentence = m.kind === "land" ? `${first}'s land record, ${when}: ${what}${m.place === "" ? "" : `, ${m.place}`}.` : `${first} in military service, ${when}${m.place === "" ? "" : `, ${m.place}`}${m.what === "" ? "" : `: ${m.what}`}.`;
    const parts: HTMLElement[] = [el("h3", "", m.kind === "land" ? "Land" : "Military service"), el("p", "", sentence)];
    if (m.note !== "") parts.push(el("p", "muted", m.note));
    if (m.source !== "") {
      const a = el("a", "ll-open", "Read the record →");
      a.href = m.source;
      parts.push(a);
    }
    if (p !== undefined && p.page !== "") {
      const a = el("a", "ll-open", `Open ${first}'s page →`);
      a.href = p.page;
      parts.push(a);
    }
    showCard(parts, x, y);
  };
  const lineCard = (l: WebLine, x: number, y: number): void => {
    const go = el("button", "ll-go", "Show the whole line →");
    go.type = "button";
    go.addEventListener("click", () => {
      hideCard();
      flyToLine(l);
    });
    showCard([el("h3", "", `The ${l.surname} line`), el("p", "", `${l.people.length} ancestors over ${l.generations} generations, ${l.from} to ${l.to}, where the name ${l.surname} passed from father to child.`), go], x, y);
  };

  frame.addEventListener("click", (event) => {
    const target = event.target as Element;
    const rect = frame.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const withData = target.closest<HTMLElement | SVGElement>("[data-id],[data-voyage],[data-place],[data-era],[data-child],[data-moment],[data-line],[data-cut]");
    if (withData === null) {
      hideCard();
      clearHighlight();
      return;
    }
    const d = withData.dataset;
    if (d["cut"] !== undefined) {
      const c = cutList.find((q) => linkKey(q.child, q.role) === d["cut"]);
      if (c) cutCard(c, x, y);
      return;
    }
    if (d["moment"] !== undefined) {
      const m = data.moments.find((q) => q.key === d["moment"]);
      if (m) momentCard(m, x, y);
      return;
    }
    if (d["line"] !== undefined) {
      const l = data.lines.find((q) => q.key === d["line"]);
      if (l) lineCard(l, x, y);
      return;
    }
    if (d["voyage"] !== undefined) {
      const v = data.voyages.find((q) => q.key === d["voyage"]);
      if (v) voyageCard(v, x, y);
      return;
    }
    if (d["place"] !== undefined) {
      const f = data.places.find((q) => q.key === d["place"]);
      if (f) placeCard(f, x, y);
      return;
    }
    if (d["child"] !== undefined) {
      const child = byId.get(d["child"]);
      const parent = byId.get(d["parent"] ?? "");
      if (child && parent) showCard([el("h3", "", `${parent.name} → ${child.name}`), el("p", "", `A line joins a parent to their child's bar in the year the child was born. Here ${LINK_WORDS[d["label"] ?? "open"] ?? ""}.`)], x, y);
      return;
    }
    if (d["era"] !== undefined) {
      const e = data.eras.find((q) => q.key === d["era"]);
      if (e) eraCard(e, x, y);
      return;
    }
    const p = byId.get(d["id"] ?? "");
    if (!p) return;
    tapped.add(p.id);
    const est = target.closest<SVGElement>("[data-est]")?.dataset["est"];
    if (est !== undefined) personCard(p, x, y, `Faded end: the ${est === "from" ? "birth" : "death"} year is estimated.`);
    else personCard(p, x, y);
  });

  rail?.addEventListener("click", (event) => {
    const b = (event.target as Element).closest<HTMLElement>("[data-era]");
    const key = b?.dataset["era"];
    const e = data.eras.find((q) => q.key === key);
    if (e !== undefined) flyToEra(e);
    const toggle = (event.target as Element).closest(".ll-rail-toggle");
    if (toggle) {
      rail.classList.remove("list");
      rail.classList.toggle("closed");
      toggle.setAttribute("aria-expanded", String(!rail.classList.contains("closed")));
      schedule();
    }
  });
  mini?.addEventListener("click", (event) => {
    const key = (event.target as Element).closest<HTMLElement>("[data-era]")?.dataset["era"];
    const e = data.eras.find((q) => q.key === key);
    if (e === undefined) return;
    const box = frame.getBoundingClientRect();
    flyToEra(e);
    eraCard(e, Math.min(event.clientX - box.left, frame.clientWidth - 330), 40);
  });
  document.querySelector(".ll-heads")?.addEventListener("click", (event) => {
    const key = (event.target as Element).closest<HTMLElement>("[data-line]")?.dataset["line"];
    const l = data.lines.find((q) => q.key === key);
    if (l !== undefined) flyToLine(l);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    hideCard();
    clearHighlight();
  });

  // The controls.
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-level]")) {
    b.addEventListener("click", () => {
      const v = Number(b.dataset["level"]);
      if (!isLevel(v)) return;
      chosen = v;
      saveLevel(v);
      saveHashSoon();
      schedule();
    });
  }
  document.querySelector("[data-fit]")?.addEventListener("click", fit);
  const modeButton = document.querySelector<HTMLButtonElement>("[data-mode]");
  const MODES = { both: "↕↔ both", time: "↕ time", width: "↔ width" } as const;
  modeButton?.addEventListener("click", () => {
    mode = mode === "both" ? "time" : mode === "time" ? "width" : "both";
    modeButton.textContent = MODES[mode];
    modeButton.setAttribute("aria-label", `Zoom stretches: ${mode}`);
  });
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-zoom]")) {
    b.addEventListener("click", () => {
      const ratio = b.dataset["zoom"] === "in" ? 1.6 : 1 / 1.6;
      const r = inset();
      if (mode === "both") glide(zoomIdentity.translate(r.x + r.w / 2 - ratio * (r.x + r.w / 2 - t.x), r.y + r.h / 2 - ratio * (r.y + r.h / 2 - t.y)).scale(t.k * ratio));
      else stretch(mode, ratio, r.x + r.w / 2, r.y + r.h / 2);
    });
  }
  document.querySelector("[data-home]")?.addEventListener("click", home);
  document.querySelector("[data-menu]")?.addEventListener("click", () => document.body.classList.toggle("show-header"));
  const key = document.querySelector<HTMLDialogElement>(".ll-key");
  document.querySelector("[data-key]")?.addEventListener("click", () => key?.showModal());
  key?.querySelector("[data-close]")?.addEventListener("click", () => key.close());
  const full = document.querySelector<HTMLButtonElement>("[data-full]");
  if (full) {
    if (typeof document.documentElement.requestFullscreen !== "function") full.hidden = true;
    full.addEventListener("click", () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      else void document.documentElement.requestFullscreen().catch(() => (full.hidden = true));
    });
  }
  window.addEventListener("hashchange", () => {
    applyHash();
  });
  new ResizeObserver(() => {
    frameW = frame.clientWidth;
    frameH = frame.clientHeight;
    schedule();
  }).observe(frame);

  buildMini();
  // A saved address restores its exact view; otherwise everyone the filter shows.
  if (applyHash()) moved = true;
  else fit();
  schedule();
  // The whole tree comes after the page is up, for the stubs and the filter's counts.
  window.setTimeout(() => void applyFilter(filter), 400);
}

/** The box of a portrait to show, in image pixels, at 3:4 around the head. */
function cropBox(p: WebPortrait): Rect {
  const aspect = 3 / 4;
  const c = p.crop;
  let x = c === null ? 0 : (c.x / 1000) * p.width;
  let y = c === null ? 0 : (c.y / 1000) * p.height;
  let w = c === null ? p.width : (c.w / 1000) * p.width;
  let h = c === null ? p.height : (c.h / 1000) * p.height;
  const mx = x + w / 2;
  const my = y + h / 2;
  if (w / h > aspect) h = w / aspect;
  else w = h * aspect;
  if (w > p.width) {
    w = p.width;
    h = w / aspect;
  }
  if (h > p.height) {
    h = p.height;
    w = h * aspect;
  }
  x = Math.min(Math.max(mx - w / 2, 0), p.width - w);
  y = c === null ? 0 : Math.min(Math.max(my - h / 2, 0), p.height - h);
  return { x, y, w, h };
}

start();
