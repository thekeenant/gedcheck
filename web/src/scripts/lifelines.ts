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
import type { WebData, WebEra, WebPerson, WebPlace, WebPortrait, WebVoyage } from "../lib/lifelines/web.ts";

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
  const svg = frame?.querySelector<SVGSVGElement>("svg.ll");
  const view = svg?.querySelector<SVGGElement>("g.viewport");
  const over = frame?.querySelector<HTMLDivElement>(".ll-over");
  const json = document.getElementById("ll-data")?.textContent;
  if (!frame || !svg || !view || !over || json === undefined || json === null) return;
  const data = JSON.parse(json) as WebData;
  const byId = new Map(data.people.map((p) => [p.id, p]));
  const axis = document.querySelector<HTMLDivElement>(".ll-axis");
  const mini = document.querySelector<HTMLDivElement>(".ll-mini");
  const rail = document.querySelector<HTMLElement>(".ll-rail");
  const railList = rail?.querySelector<HTMLOListElement>("ol") ?? null;
  const card = document.querySelector<HTMLDivElement>(".ll-card");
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
  let highlighted: string | null = null;

  /** Screen pixels per drawing unit at zoom 1: the drawing's width fitted to the frame's. */
  const base = (): number => frame.clientWidth / data.width;
  const phone = (): boolean => frame.clientWidth < 700;
  /** The part of the frame not under the pinned axis, timeline and rail. */
  const inset = (): Rect => {
    const w = frame.clientWidth;
    const h = frame.clientHeight;
    const open = rail?.classList.contains("closed") === false;
    if (phone()) return { x: 40, y: 44, w: w - 40, h: h - 44 - (open ? 118 : 40) };
    const left = 92 + 44 + (open ? 250 : 0);
    return { x: left, y: 0, w: w - left, h };
  };
  const sx = (x: number): number => t.k * base() * x + t.x;
  const sy = (y: number): number => t.k * base() * y + t.y;
  const yearAt = (screenY: number): number => data.top - ((screenY - t.y) / (t.k * base()) - data.chartTop) / data.yearUnit;
  const yOfYear = (year: number): number => data.chartTop + (data.top - year) * data.yearUnit;

  const behaviour = zoom<HTMLDivElement, unknown>()
    .scaleExtent([0.6, 400])
    .on("zoom", (event: D3ZoomEvent<HTMLDivElement, unknown>) => {
      t = event.transform;
      view.setAttribute("transform", `translate(${t.x / base()} ${t.y / base()}) scale(${t.k})`);
      schedule();
      saveHashSoon();
    });
  const selection = select(frame);
  selection.call(behaviour).on("dblclick.zoom", null);

  /** Moves the view so drawing point (x, y) is at the middle of the free part, at zoom k. */
  const centre = (x: number, y: number, k: number): void => {
    const r = inset();
    const b = base();
    selection.call(behaviour.transform, zoomIdentity.translate(r.x + r.w / 2 - k * b * x, r.y + r.h / 2 - k * b * y).scale(k));
  };
  /** The first view: the root at the top centre, from today down to the great-grandparents'
   * births. The parents and grandparents are named in the rows above the chart even when
   * their bars are off to the side. */
  const home = (): void => {
    const deeper = data.people.filter((p) => p.gen <= 3 && !(p.living && p.years === ""));
    if (deeper.length === 0) return fit();
    const lowest = Math.max(...deeper.map((p) => p.bottom), data.chartTop + 40);
    const r = inset();
    const k = Math.max(0.6, Math.min((r.h - HEADER - 8) / (base() * (lowest + 10 - data.chartTop)), 400));
    const centreX = byId.get(data.root)?.x ?? data.width / 2;
    selection.call(behaviour.transform, zoomIdentity.translate(r.x + r.w / 2 - k * base() * centreX, r.y + HEADER + 6 - k * base() * data.chartTop).scale(k));
  };
  const fit = (): void => {
    const r = inset();
    const k = Math.min(r.w / (base() * data.width), r.h / (base() * data.height));
    selection.call(behaviour.transform, zoomIdentity.translate(r.x, r.y).scale(k));
  };

  // The address holds the view.
  let hashTimer = 0;
  const saveHashSoon = (): void => {
    window.clearTimeout(hashTimer);
    hashTimer = window.setTimeout(() => {
      const r = inset();
      const midX = (r.x + r.w / 2 - t.x) / (t.k * base());
      const parts = [`x=${(midX / data.width).toFixed(4)}`, `y=${Math.round(yearAt(r.y + r.h / 2))}`, `z=${t.k.toFixed(2)}`, `lod=${LEVEL_NAMES[chosen]}`];
      if (focus !== null) parts.push(`p=${encodeURIComponent(focus)}`);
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
    const z = num("z", 0.6, 400);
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
    const col = data.column * base() * t.k;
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
    const lv = level();
    svg.dataset["lod"] = String(lv);
    // One drawing unit is base() pixels across the frame's width, whatever its height.
    svg.setAttribute("viewBox", `0 0 ${data.width} ${frame.clientHeight / base()}`);
    svg.style.setProperty("--ll-px", String(base() * t.k));
    for (const b of document.querySelectorAll<HTMLButtonElement>("[data-level]")) {
      b.setAttribute("aria-pressed", String(Number(b.dataset["level"]) === chosen));
    }
    const r = inset();
    const W = frame.clientWidth;
    const H = frame.clientHeight;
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
      for (const name of p.name === short ? [p.name] : [p.name, short]) {
        const yearsW = p.years === "" ? 0 : width(` ${p.years}`, 12, 500);
        const w = width(name, NAME_PX, 600) + yearsW + 4;
        const withDetail = detail === "" ? 0 : Math.min(width(detail, DETAIL_PX, 500), 420);
        // Right of the bar, or left of it when the right edge is near.
        const x = bx + 7 + Math.max(w, withDetail) <= W - 4 ? bx + 7 : bx - 7 - w;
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
          if (p.years !== "") div.append(el("span", "y", ` ${p.years}`));
          if (ok && detail !== "") {
            div.append(el("span", "d", detail));
            taken.push(rect);
          } else taken.push(nameOnly);
          if (name !== p.name) div.title = p.name;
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

    // Faces: nearest generations first, a few at Overview, more as there is room.
    const face = lv === 1 ? FACE_SMALL : FACE_LARGE;
    let faces = 0;
    for (const p of [...visible].filter((q) => q.portrait !== null).sort((a, b) => a.gen - b.gen)) {
      if (lv === 1 && faces >= 12) break;
      const pic = p.portrait;
      if (pic === null) continue;
      const adult = Math.min(p.from + 30, (p.from + p.to) / 2);
      const ax = sx(p.x);
      const ay = Math.min(Math.max(sy(yOfYear(adult)), sy(p.top) + face[1] / 2), sy(p.bottom) - face[1] / 2);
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
      const pic = v.picture !== null && (lv >= 2 || faces < 12) ? SHIP : null;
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
        const w = Math.max(PLACE[0], Math.min(width(title, 12, 600) + 6, 150));
        const h = PLACE[1] + 18;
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
        img.style.width = `${PLACE[0]}px`;
        img.style.height = `${PLACE[1]}px`;
        div.append(img, el("span", "ll-ship-title", title));
        parts.push(div);
        lines.push(`<path d="M${ax} ${ay} L${at.x < ax ? at.x + Math.min(at.w, PLACE[0]) : at.x} ${at.y + PLACE[1] / 2}"/>`);
      }
    }

    // The rest of the names, as room allows.
    {
      const col = data.column * base() * t.k;
      const rest = [...visible].filter((q) => q.gen > 2 && (lv >= 2 || col >= 4)).sort((a, b) => a.gen - b.gen || b.to - b.from - (a.to - a.from));
      for (const p of rest.slice(0, 700)) nameOf(p);
    }

    over.replaceChildren(...parts, leaders);
    leaders.setAttribute("viewBox", `0 0 ${W} ${H}`);
    leaders.innerHTML = lines.join("");

    drawAxis(r);
    drawMini(r);
    drawRail(r, visible);
  };

  // The pinned year axis: a label every so many years, at least 44 px apart.
  const drawAxis = (r: Rect): void => {
    if (!axis) return;
    const perYear = data.yearUnit * base() * t.k;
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
    axis.replaceChildren(...out);
  };

  // The world timeline: every era as a segment from the earliest year to today, and a window
  // for the years in view. Tapping or dragging on it moves the chart to those years.
  const miniParts: { era: WebEra; seg: HTMLButtonElement; label: HTMLSpanElement | null; lane: number }[] = [];
  const miniWindow = el("div", "ll-mini-window");
  const miniSpan = (): number => data.top - data.bottom;
  const buildMini = (): void => {
    if (!mini) return;
    const lanes: number[] = [];
    for (const e of data.eras) {
      const seg = el("button", `ll-mini-seg ${e.kind}`);
      seg.type = "button";
      seg.dataset["era"] = e.key;
      seg.title = `${e.title}, ${e.from === e.to ? e.from : `${e.from}–${e.to}`}`;
      seg.setAttribute("aria-label", seg.title);
      // Eras that overlap go side by side; events are marks without a label of their own.
      let lane = lanes.findIndex((end) => end < e.from);
      if (lane < 0) lane = lanes.length;
      lanes[lane] = e.to;
      const label = e.kind === "era" ? el("span", "ll-mini-label", shortTitle(e.title)) : null;
      if (label !== null) label.dataset["era"] = e.key;
      miniParts.push({ era: e, seg, label, lane: Math.min(lane, 2) });
    }
    mini.replaceChildren(miniWindow, ...miniParts.flatMap((m) => (m.label === null ? [m.seg] : [m.seg, m.label])));
    const go = (clientX: number, clientY: number): void => {
      const box = mini.getBoundingClientRect();
      const f = phone() ? (clientX - box.left) / box.width : 1 - (clientY - box.top) / box.height;
      const year = data.bottom + Math.min(1, Math.max(0, f)) * miniSpan();
      const r = inset();
      const midX = (r.x + r.w / 2 - t.x) / (t.k * base());
      centre(midX, yOfYear(year), t.k);
    };
    let dragging = false;
    mini.addEventListener("pointerdown", (e) => {
      dragging = true;
      mini.setPointerCapture(e.pointerId);
      go(e.clientX, e.clientY);
    });
    mini.addEventListener("pointermove", (e) => {
      if (dragging) go(e.clientX, e.clientY);
    });
    mini.addEventListener("pointerup", () => (dragging = false));
  };
  const drawMini = (r: Rect): void => {
    if (!mini) return;
    const horizontal = phone();
    const length = horizontal ? mini.clientWidth : mini.clientHeight;
    const pos = (year: number): number => ((year - data.bottom) / miniSpan()) * length;
    // Labels that would run into the last one shown are left to the segment's title.
    let last = -Infinity;
    const sorted = [...miniParts].sort((a, b) => a.era.from - b.era.from);
    for (const m of sorted) {
      const a = pos(m.era.from);
      const len = Math.max(pos(m.era.to + 1) - a, 3);
      if (horizontal) m.seg.style.cssText = `left:${a}px;width:${Math.max(len, 5)}px;top:${4 + m.lane * 8}px;height:7px`;
      else m.seg.style.cssText = `bottom:${a}px;height:${len}px;left:${4 + m.lane * 7}px;width:5px`;
      if (m.label === null) continue;
      if (horizontal) {
        const w = width(m.label.textContent ?? "", 11, 600);
        const x = Math.min(a, length - w - 2);
        const shown = x > last + 6 && x + w < length;
        m.label.style.cssText = `left:${x}px;top:${m.lane > 0 ? 26 : 26}px;${shown ? "" : "display:none"}`;
        if (shown) last = x + w;
      } else {
        const yy = length - a - len / 2 - 6;
        const shown = Math.abs(yy - last) > 14;
        m.label.style.cssText = `left:26px;top:${Math.max(0, yy)}px;max-width:62px;overflow:hidden;text-overflow:ellipsis;${shown ? "" : "display:none"}`;
        if (shown) last = yy;
      }
    }
    const lo = Math.max(data.bottom, yearAt(r.y + r.h));
    const hi = Math.min(data.top, yearAt(r.y));
    const a = pos(lo);
    const b = Math.max(pos(hi), a + 4);
    miniWindow.style.cssText = horizontal ? `left:${a}px;width:${b - a}px;top:1px;bottom:1px` : `bottom:${a}px;height:${b - a}px;left:1px;right:1px`;
  };

  // What was happening: the eras and events in the years in view that reached someone in view.
  const drawRail = (r: Rect, visible: WebPerson[]): void => {
    if (!railList) return;
    const lo = yearAt(r.y + r.h);
    const hi = yearAt(r.y);
    const ids = new Set(visible.map((p) => p.id));
    const shown = data.eras.filter((e) => e.to >= lo && e.from <= hi && e.people.some((id) => ids.has(id)));
    const items = shown.map((e) => {
      const li = el("li", e.key === highlighted ? "on" : "");
      const b = el("button", "");
      b.type = "button";
      b.dataset["era"] = e.key;
      b.append(el("span", "yrs", e.from === e.to ? String(e.from) : `${e.from}–${e.to}`), el("span", "t", e.title));
      if (e.note !== "") b.append(el("span", "note", e.note));
      li.append(b);
      return li;
    });
    if (items.length === 0) items.push(el("li", "none", "Nothing from the history list in these years."));
    railList.replaceChildren(...items);
  };

  const highlight = (key: string | null): void => {
    highlighted = highlighted === key ? null : key;
    for (const e of svg.querySelectorAll<SVGElement>("[data-era]")) e.classList.toggle("hl", e.dataset["era"] === highlighted);
    for (const m of miniParts) m.seg.classList.toggle("hl", m.era.key === highlighted);
    schedule();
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
    parts.push(copyLink());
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
    showCard([el("h3", "", e.title), el("p", "", e.from === e.to ? String(e.from) : `${e.from} to ${e.to}`), el("p", "", e.note), el("p", "muted", `The tint covers the ${e.people.length} ancestors alive then in the places it reached.`)], x, y);
  };

  frame.addEventListener("click", (event) => {
    const target = event.target as Element;
    const rect = frame.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const withData = target.closest<HTMLElement | SVGElement>("[data-id],[data-voyage],[data-place],[data-era],[data-child]");
    if (withData === null) {
      hideCard();
      return;
    }
    const d = withData.dataset;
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
    const est = target.closest<SVGElement>("[data-est]")?.dataset["est"];
    const moment = withData.dataset["moment"];
    if (est !== undefined) personCard(p, x, y, `Faded end: the ${est === "from" ? "birth" : "death"} year is estimated.`);
    else if (moment !== undefined) personCard(p, x, y, `${moment === "military" ? "Military service" : "Land"}, ${withData.dataset["year"] ?? ""}.`);
    else personCard(p, x, y);
  });

  rail?.addEventListener("click", (event) => {
    const b = (event.target as Element).closest<HTMLElement>("[data-era]");
    const key = b?.dataset["era"];
    if (key !== undefined) highlight(key);
    const toggle = (event.target as Element).closest(".ll-rail-toggle");
    if (toggle) {
      rail.classList.toggle("closed");
      toggle.setAttribute("aria-expanded", String(!rail.classList.contains("closed")));
      schedule();
    }
  });
  mini?.addEventListener("click", (event) => {
    const key = (event.target as Element).closest<HTMLElement>("[data-era]")?.dataset["era"];
    if (key !== undefined) highlight(key);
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
  window.addEventListener("resize", schedule);

  buildMini();
  if (!applyHash()) home();
  schedule();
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

/** A few words for the world timeline. */
function shortTitle(title: string): string {
  return title
    .replace(/^American /, "")
    .replace(/ to New England$/, "")
    .replace(/ to America$/, "")
    .replace(/^First World War$/, "WWI")
    .replace(/^Second World War$/, "WWII")
    .replace(/'s constitution$/, " 1814");
}

start();
