// The lifelines chart as an SVG string, for the page and the posters.
//
// Every element carries its detail level as a class: lod-1 (overview: bars, links, era bands,
// family-line labels, voyages), lod-2 (people: names and years, portraits, ship pictures, event
// titles), lod-3 (full: places, occupations, notes, every event marker). The page shows levels
// with CSS; a poster is drawn with only the levels it prints.
import { scaleLinear, type ScaleLinear } from "d3-scale";
import { linkHorizontal } from "d3-shape";
import type { Detail } from "../../types/generated/Detail.ts";
import type { Era } from "../../types/generated/Era.ts";
import type { LifeEvent } from "../../types/generated/LifeEvent.ts";
import type { Lifelines } from "../../types/generated/Lifelines.ts";
import type { Moment } from "../../types/generated/Moment.ts";
import type { Picture } from "../../types/generated/Picture.ts";
import { layout, type Layout, type Placed } from "./layout.ts";

export type Level = 1 | 2 | 3;

export const LEVELS: Record<Detail, Level> = { overview: 1, people: 2, full: 3 };

/** Sizes in the SVG's user units. */
export interface Style {
  /** Width of one column of bars. */
  column: number;
  /** Height of one year. */
  year: number;
  /** Names and years. */
  name: number;
  /** Places, occupations and notes. */
  detail: number;
  /** Family-line labels, era titles and the year axis. */
  label: number;
  /** The side margins for era pictures (left) and ship pictures and events (right). */
  gutter: number;
  /** Draw only up to this level (a poster); undefined draws all, tagged (the page). */
  only?: Level;
  /** A title block for a poster. */
  title?: string;
  /** Generations drawn, when a poster leaves the deepest out. */
  generations?: number;
}

export const WEB_STYLE: Style = { column: 14, year: 8, name: 8, detail: 5.5, label: 13, gutter: 190 };

const esc = (t: string): string =>
  t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const n = (v: number): string => (Math.round(v * 10) / 10).toString();
/** About how wide a run of text is, for fitting and collisions. */
const textWidth = (t: string, size: number): number => t.length * size * 0.52;

/** The countries in a fixed order (most people first), so the page and posters agree. */
export function countryOrder(data: Lifelines): string[] {
  const count = new Map<string, number>();
  for (const p of data.people) {
    const c = p.born?.place?.country ?? p.died?.place?.country;
    if (c !== undefined && c !== "Not placed") count.set(c, (count.get(c) ?? 0) + 1);
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
}

/** Eight colour slots; a ninth country and "Not placed" fold into slot 8, "other". */
const SLOTS = 8;

function yearText(e: LifeEvent | null): string {
  if (e === null) return "?";
  return e.low === e.high ? `${e.low}` : `c. ${Math.round((e.low + e.high) / 2)}`;
}

function years(p: Placed): string {
  if (p.person.living) return p.person.born === null ? "" : `born ${p.person.born.low}`;
  if (p.person.born === null && p.person.died === null) return "";
  return `${yearText(p.person.born)}–${p.person.died === null ? "" : yearText(p.person.died)}`;
}

function surname(name: string): string {
  const words = name.replace(/\(.*?\)/g, "").trim().split(/\s+/);
  return words[words.length - 1] ?? name;
}

/** The country a person was living in during `year`. */
function countryAt(p: Placed, year: number): string {
  const later = p.homes.later;
  return later !== undefined && year >= later.year ? later.country : p.homes.first;
}

/** Whether an era or event reached this person: alive then, in one of its places. */
export function reached(era: Era, p: Placed): boolean {
  if (p.person.living && p.person.born === null) return false;
  if (p.span.to < era.from || p.span.from > era.to) return false;
  if (era.places.length === 0) return true;
  const tokens = [countryAt(p, era.from), countryAt(p, era.to)];
  for (const e of [p.person.born, p.person.died]) {
    if (e?.place) tokens.push(e.place.text, e.place.region ?? "");
  }
  const lower = tokens.filter((t) => t !== "").map((t) => t.toLowerCase());
  return era.places.some((want) => {
    const w = want.toLowerCase();
    return lower.some((t) => t === w || t.includes(w));
  });
}

/** Items in a side margin, pushed apart so none overlaps the one above. */
interface Callout {
  y: number;
  height: number;
  draw: (y: number) => string;
}

function stack(items: Callout[], top: number): string {
  let next = top;
  return items
    .sort((a, b) => a.y - b.y)
    .map((c) => {
      const y = Math.max(c.y - c.height / 2, next);
      next = y + c.height + 6;
      return c.draw(y);
    })
    .join("\n");
}

function image(pic: Picture, x: number, y: number, w: number, h: number, cls: string): string {
  return `<a href="${esc(pic.link)}" class="${cls}"><image href="${esc(pic.file)}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="xMidYMid slice"><title>${esc(
    `${pic.title !== "" ? `${pic.title}. ` : ""}${pic.credit}`,
  )}</title></image><rect class="frame" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"/></a>`;
}

/** The colour key: each country slot the chart uses, by name. */
export function legendOf(data: Lifelines, lay: Layout): { slot: number; label: string }[] {
  const countries = countryOrder(data);
  const slot = (c: string): number => {
    const i = countries.indexOf(c);
    return i < 0 || i >= SLOTS - 1 ? SLOTS - 1 : i;
  };
  const used = new Set(lay.people.flatMap((p) => [slot(p.homes.first), ...(p.homes.later === undefined ? [] : [slot(p.homes.later.country)])]));
  return [...used].sort((a, b) => a - b).map((i) => ({ slot: i, label: i === SLOTS - 1 ? "Other or not placed" : countries[i] ?? "" }));
}

export interface Drawn {
  svg: string;
  width: number;
  height: number;
  layout: Layout;
}

/** The chart. `attrs` goes on the root `<svg>` element. */
export function draw(data: Lifelines, style: Style, attrs = ""): Drawn {
  const lay = layout(data, style.generations);
  const show = (level: Level): boolean => style.only === undefined || level <= style.only;
  const countries = countryOrder(data);
  const slot = (c: string): number => {
    const i = countries.indexOf(c);
    return i < 0 || i >= SLOTS - 1 ? SLOTS - 1 : i;
  };
  const { column: W, gutter: G } = style;
  const header = style.label * (style.only === undefined ? 10 : 6) + (style.title === undefined ? 0 : style.label * 4);
  const chartTop = header;
  const y: ScaleLinear<number, number> = scaleLinear()
    .domain([lay.top, lay.bottom])
    .range([chartTop, chartTop + (lay.top - lay.bottom) * style.year]);
  const width = G * 2 + lay.columns * W;
  const footer = style.label * (style.only === undefined ? 2 : 7);
  const height = (y(lay.bottom) ?? 0) + footer;
  const cx = (p: Placed): number => G + (p.column + 0.5) * W;
  const bar = Math.max(2, W * 0.26);
  const out: string[] = [];
  const push = (level: Level, s: string): void => {
    if (show(level)) out.push(s);
  };

  // Title block.
  if (style.title !== undefined) {
    push(1, `<text class="title lod-1" x="${n(G)}" y="${n(style.label * 2.6)}" font-size="${n(style.label * 2.2)}">${esc(style.title)}</text>`);
    const subtitle = `${lay.people.length} people${style.generations === undefined ? "" : `, ${style.generations} generations`}, ${lay.bottom}–${lay.top}. Each bar is a life; the newest generation is at the top.`;
    push(1, `<text class="subtitle lod-1" x="${n(G)}" y="${n(style.label * 4.2)}" font-size="${n(style.label * 0.9)}">${esc(subtitle)}</text>`);
  }

  // The year axis: a rule every 50 years, labelled at both edges.
  const axis: string[] = [];
  for (let yr = Math.ceil(lay.bottom / 50) * 50; yr <= lay.top; yr += 50) {
    const yy = n(y(yr) ?? 0);
    const major = yr % 100 === 0;
    axis.push(`<line class="grid${major ? " major" : ""}" x1="${n(G * 0.55)}" x2="${n(width - G * 0.55)}" y1="${yy}" y2="${yy}"/>`);
    const fs = n(style.label * 0.85);
    axis.push(`<text class="axis keep" style="--fs:${fs}" x="2" y="${yy}" font-size="${fs}" dy="-0.3em">${yr}</text>`);
    axis.push(`<text class="axis keep" style="--fs:${fs}" x="${n(width - 2)}" y="${yy}" font-size="${fs}" text-anchor="end" dy="-0.3em">${yr}</text>`);
  }
  push(1, `<g class="lod-1">${axis.join("")}</g>`);

  // Era bands, over the columns of the people they reached, titled in the left margin.
  const history = data.history;
  const left: Callout[] = [];
  const bandLabels: string[] = [];
  const right: Callout[] = [];
  for (const era of history?.eras ?? []) {
    const hit = lay.people.filter((p) => reached(era, p));
    if (hit.length === 0) continue;
    const x0 = G + Math.min(...hit.map((p) => p.column)) * W;
    const x1 = G + (Math.max(...hit.map((p) => p.column)) + 1) * W;
    const top = y(era.to + 1) ?? 0;
    const bottom = y(era.from) ?? 0;
    const h = Math.max(bottom - top, style.year * 2);
    push(1, `<rect class="era lod-1" x="${n(x0)}" y="${n(top)}" width="${n(x1 - x0)}" height="${n(h)}"><title>${esc(`${era.title}, ${era.from}–${era.to}. ${era.note}`)}</title></rect>`);
    // On the page, a title in the band itself, kept readable when the whole chart is in view.
    if (style.only === undefined) {
      bandLabels.push(`<text class="band-label keep lod-1" style="--fs:${n(style.label)}" x="${n(x0 + style.label * 0.3)}" y="${n(top + h / 2)}" font-size="${n(style.label)}" dy="0.35em">${esc(era.title)}</text>`);
    }
    const imgW = G * 0.8;
    const imgH = era.image === null ? 0 : imgW * 0.62;
    const noteLines = era.note === "" || !show(3) ? 0 : 3;
    left.push({
      y: top + h / 2,
      height: style.label * 2.4 + imgH + noteLines * style.detail * 1.25,
      draw: (yy) => {
        const parts: string[] = [];
        const x = G * 0.08;
        parts.push(`<text class="era-title lod-1" x="${n(x)}" y="${n(yy + style.label)}" font-size="${n(style.label)}">${esc(era.title)}</text>`);
        parts.push(`<text class="era-years lod-1" x="${n(x)}" y="${n(yy + style.label * 2)}" font-size="${n(style.label * 0.75)}">${era.from === era.to ? era.from : `${era.from}–${era.to}`}</text>`);
        // A leader from the title to the band.
        parts.push(`<path class="leader lod-1" d="M${n(x + imgW)} ${n(yy + style.label * 0.6)} H${n(x0)} V${n(top + h / 2)}"/>`);
        if (era.image !== null) parts.push(image(era.image, x, yy + style.label * 2.4, imgW, imgH, "pic lod-1"));
        if (noteLines > 0 && show(3)) {
          parts.push(wrap(era.note, x, yy + style.label * 2.4 + imgH + style.detail * 1.3, imgW, style.detail, "era-note lod-3", 3));
        }
        return parts.join("");
      },
    });
  }

  // Links: each parent joins the child's bar where the child is born.
  const curve = linkHorizontal<{ source: [number, number]; target: [number, number] }, [number, number]>();
  for (const l of lay.links) {
    if (l.child.person.living && l.child.person.born === null) continue;
    if (l.parent.person.living && l.parent.person.born === null) {
      // A living parent has no bar: the link runs from their name above the chart.
      const d = curve({ source: [cx(l.parent), chartTop - style.label * 0.4], target: [cx(l.child), y(l.child.span.to) ?? 0] });
      if (d !== null) push(1, `<path class="link ${l.label} lod-1" d="${d}"/>`);
      continue;
    }
    const yb = y(l.child.span.from) ?? 0;
    const parentEnd = y(Math.max(l.parent.span.from, Math.min(l.parent.span.to, l.child.span.from))) ?? 0;
    const d = curve({ source: [cx(l.parent), parentEnd + style.year * 0.5], target: [cx(l.child), yb] });
    if (d !== null) push(1, `<path class="link ${l.label}${l.again ? " again" : ""} lod-1" d="${d}"/>`);
  }

  // Bars, with the voyage that changed a person's country drawn as a dotted jump.
  const markers: string[] = [];
  const voyagesByKey = new Map<string, { year: number; pic: Picture | undefined; ship: string | undefined; note: string | null; people: Placed[] }>();
  for (const p of lay.people) {
    const x = cx(p);
    const living = p.person.living;
    if (living && p.person.born === null) continue;
    const yTo = y(p.span.to) ?? 0;
    const yFrom = y(p.span.from) ?? 0;
    const later = p.homes.later;
    const segs: [number, number, string][] = later === undefined
      ? [[yTo, yFrom, p.homes.first]]
      : [
          [yTo, y(later.year) ?? 0, later.country],
          [y(later.year) ?? 0, yFrom, p.homes.first],
        ];
    const parts: string[] = [];
    for (const [a, b, c] of segs) {
      parts.push(`<rect class="bar c${slot(c)}" x="${n(x - bar / 2)}" y="${n(a)}" width="${n(bar)}" height="${n(Math.max(b - a, 1))}" rx="${n(bar / 2)}"/>`);
    }
    // Estimated ends fade out.
    if (!p.span.toKnown && !living) parts.push(`<rect class="est" x="${n(x - bar / 2 - 0.5)}" y="${n(yTo - 0.5)}" width="${n(bar + 1)}" height="${n(Math.min(style.year * 8, yFrom - yTo) + 0.5)}" fill="url(#fade-down)"/>`);
    if (!p.span.fromKnown) parts.push(`<rect class="est" x="${n(x - bar / 2 - 0.5)}" y="${n(yFrom - Math.min(style.year * 8, yFrom - yTo))}" width="${n(bar + 1)}" height="${n(Math.min(style.year * 8, yFrom - yTo) + 0.5)}" fill="url(#fade-up)"/>`);
    if (living) parts.push(`<path class="arrow" d="M${n(x - bar)} ${n(yTo + bar)} L${n(x)} ${n(yTo - bar * 0.4)} L${n(x + bar)} ${n(yTo + bar)}"/>`);
    const tip = `${p.person.name}${years(p) === "" ? "" : `, ${years(p)}`}`;
    const href = p.person.page ?? "";
    push(1, `<a class="person lod-1" data-id="${esc(p.person.id)}"${href === "" ? "" : ` href="${esc(href)}"`}><title>${esc(tip)}</title>${parts.join("")}</a>`);
    if (later !== undefined) {
      const yv = y(later.year) ?? 0;
      const k = style.year * 3;
      push(1, `<path class="voyage lod-1" d="M${n(x)} ${n(yv + k)} C${n(x - W * 0.9)} ${n(yv + k)} ${n(x - W * 0.9)} ${n(yv - k)} ${n(x)} ${n(yv - k)}"/><circle class="voyage-dot lod-1" cx="${n(x)}" cy="${n(yv)}" r="${n(bar * 0.7)}"/>`);
    }

    // Name and years down the right of the bar, then the details at level 3.
    const portraitH = p.person.portrait === null || !show(2) ? 0 : W * 0.95;
    const room = yFrom - yTo - portraitH - style.year * 2;
    const tx = x + bar / 2 + style.name * 0.25;
    const ty = yTo + portraitH + style.year;
    const name = fit(`${p.person.name}  ${years(p)}`, room + style.year * 3, style.name);
    if (name !== "") push(2, `<text class="name lod-2" font-size="${n(style.name)}" transform="translate(${n(tx)} ${n(ty)}) rotate(90)" dy="0.8em">${esc(name)}</text>`);
    if (p.person.portrait !== null && show(2)) {
      push(2, `<a class="lod-2" href="${esc(href)}"><clipPath id="clip-${esc(p.person.id)}"><circle cx="${n(x)}" cy="${n(yTo + W * 0.47)}" r="${n(W * 0.45)}"/></clipPath><image href="${esc(p.person.portrait)}" x="${n(x - W * 0.45)}" y="${n(yTo + W * 0.02)}" width="${n(W * 0.9)}" height="${n(W * 0.9)}" clip-path="url(#clip-${esc(p.person.id)})" preserveAspectRatio="xMidYMid slice"/></a>`);
    }
    const details = [
      p.person.born?.place?.text === undefined ? "" : `b. ${p.person.born.place.text}`,
      p.person.occupation ?? "",
      p.person.died?.place?.text === undefined ? "" : `d. ${p.person.died.place.text}`,
    ].filter((t) => t !== "");
    const used = textWidth(name, style.name) + style.name;
    const detail = fit(details.join(" · "), room - used, style.detail);
    if (detail !== "") push(3, `<text class="detail lod-3" font-size="${n(style.detail)}" transform="translate(${n(tx)} ${n(ty + used)}) rotate(90)" dy="1.1em">${esc(detail)}</text>`);

    // Family moments on the bar: voyages, military service, land.
    for (const m of p.person.moments) {
      const ym = y(m.year) ?? 0;
      const shape = m.kind === "military" ? star(x, ym, bar * 1.3) : m.kind === "land" ? `<rect x="${n(x - bar)}" y="${n(ym - bar)}" width="${n(bar * 2)}" height="${n(bar * 2)}"/>` : `<circle cx="${n(x)}" cy="${n(ym)}" r="${n(bar * 0.9)}"/>`;
      markers.push(`<g class="moment ${m.kind} lod-3"><title>${esc(`${p.person.name}: ${m.title}, ${m.year}${m.note === null ? "" : `. ${m.note}`}`)}</title>${shape}</g>`);
    }
    // One voyage per person: an emigration and an arrival within a year are the same crossing.
    const voyages = p.person.moments.filter((m) => m.kind === "voyage");
    const crossings: Moment[][] = [];
    for (const m of voyages) {
      const same = crossings.find((c) => c.some((o) => Math.abs(o.year - m.year) <= 1));
      if (same !== undefined) same.push(m);
      else crossings.push([m]);
    }
    for (const c of crossings) {
      const pic = c.flatMap((m) => m.pictures)[0];
      const cites = c.flatMap((m) => m.cites);
      const ship = history?.ships.find((sc) => cites.includes(sc.source))?.ship;
      const note = c.map((m) => m.note).find((t) => t !== null && /ship|steamer|on the /i.test(t)) ?? c.map((m) => m.note).find((t) => t !== null) ?? null;
      const key = pic?.file ?? (ship === undefined ? `${p.person.id}-${c[0]?.year ?? 0}` : `${ship}-${c[0]?.year ?? 0}`);
      const year = Math.min(...c.map((m) => m.year));
      const v = voyagesByKey.get(key);
      if (v === undefined) voyagesByKey.set(key, { year, pic, ship, note, people: [p] });
      else v.people.push(p);
    }
  }
  // Each voyage beside the bar that made it: the ship's picture when the records hold one of
  // that very ship, its name when known, and who sailed, put in the nearest space no bar or
  // other picture takes, with a leader to each sailor's bar.
  const taken: Box[] = [];
  const bars: Box[] = lay.people
    .filter((q) => !(q.person.living && q.person.born === null))
    .map((q) => ({ x: cx(q) - W * 0.5, y: y(q.span.to) ?? 0, w: W, h: (y(q.span.from) ?? 0) - (y(q.span.to) ?? 0) }));
  const sorted = [...voyagesByKey.values()].sort((a, b) => (a.pic === undefined ? 1 : 0) - (b.pic === undefined ? 1 : 0) || a.year - b.year);
  for (const v of sorted) {
    const first = v.people[0];
    if (first === undefined) continue;
    const w = v.pic === undefined ? W * 6 : W * 7;
    const h = v.pic === undefined ? 0 : w * 0.62;
    const names = v.people.length > 2 ? `${first.person.name} and ${v.people.length - 1} others` : v.people.map((q) => q.person.name).join(" and ");
    const title = v.ship === undefined ? `Voyage, ${v.year}` : `${v.ship}, ${v.year}`;
    const nameSize = style.detail;
    const titleSize = style.name * 0.85;
    const nameLines = Math.min(3, Math.ceil(textWidth(names, nameSize) / w));
    const boxH = h + titleSize * 1.4 + nameLines * nameSize * 1.25 + (show(3) && v.note !== null ? nameSize * 2.6 : 0);
    const yv = y(v.year) ?? 0;
    const at = findSpace({ x: cx(first), y: yv }, w, boxH, [...bars, ...taken], W, style.year);
    taken.push({ x: at.x - 2, y: at.y - 2, w: w + 4, h: boxH + 4 });
    const leaders = v.people.map((q) => `<path class="leader ship-leader" d="M${n(cx(q))} ${n(yv)} L${n(at.x + (cx(q) < at.x ? 0 : w))} ${n(at.y + Math.max(h, titleSize) / 2)}"/>`).join("");
    const picture = v.pic === undefined ? "" : image(v.pic, at.x, at.y, w, h, "pic");
    const t1 = `<text class="callout-title" x="${n(at.x)}" y="${n(at.y + h + titleSize * 1.05)}" font-size="${n(titleSize)}">${esc(title)}</text>`;
    const t2 = wrap(names, at.x, at.y + h + titleSize * 1.4 + nameSize, w, nameSize, "callout-names", 3);
    const t3 = show(3) && v.note !== null ? wrap(v.note, at.x, at.y + h + titleSize * 1.4 + nameLines * nameSize * 1.25 + nameSize, w, nameSize * 0.9, "lod-3 callout-note", 2) : "";
    push(2, `<g class="lod-2 voyage-callout"><rect class="callout-bg" x="${n(at.x - 1)}" y="${n(at.y - 1)}" width="${n(w + 2)}" height="${n(boxH + 2)}"/>${leaders}${picture}${t1}${t2}${t3}</g>`);
  }
  if (show(3)) out.push(...markers);

  // Events from the history file: a tick on each bar they reached and a title on the right.
  for (const ev of history?.events ?? []) {
    const hit = lay.people.filter((p) => reached(ev, p));
    if (hit.length === 0) continue;
    const ye = y(ev.from) ?? 0;
    for (const p of hit) push(3, `<line class="event-tick lod-3" x1="${n(cx(p) - bar)}" x2="${n(cx(p) + bar)}" y1="${n(ye)}" y2="${n(ye)}"/>`);
    if (!show(2)) continue;
    const pic = ev.image;
    const w = G * 0.8;
    const h = pic === null ? 0 : w * 0.6;
    right.push({
      y: ye,
      height: style.label * 1.9 + h + (show(3) && ev.note !== "" ? style.detail * 3.8 : 0),
      draw: (yy) =>
        `<g class="lod-2 event"><text class="event-title" x="${n(width - G * 0.88)}" y="${n(yy + style.label * 0.8)}" font-size="${n(style.label * 0.85)}">${esc(ev.title)}</text><text class="era-years" x="${n(width - G * 0.88)}" y="${n(yy + style.label * 1.65)}" font-size="${n(style.label * 0.7)}">${ev.from === ev.to ? ev.from : `${ev.from}–${ev.to}`}</text>${pic === null ? "" : image(pic, width - G * 0.88, yy + style.label * 1.9, w, h, "pic")}${show(3) && ev.note !== "" ? wrap(ev.note, width - G * 0.88, yy + style.label * 1.9 + h + style.detail * 1.2, w, style.detail, "lod-3 callout-note", 3) : ""}<path class="leader" d="M${n(width - G * 0.92)} ${n(yy + style.label * 0.5)} H${n(width - G)}"/></g>`,
    });
  }

  // Moments from the history file, for one ancestor each.
  for (const fm of history?.family ?? []) {
    const p = lay.byId.get(fm.person.replaceAll("@", ""));
    if (p === undefined) continue;
    const ym = y(fm.year) ?? 0;
    push(3, `<g class="moment family lod-3"><title>${esc(`${p.person.name}: ${fm.title}, ${fm.year}. ${fm.note}`)}</title>${star(cx(p), ym, bar * 1.3)}</g>`);
    const pic = fm.image;
    if (pic === null || !show(2)) continue;
    const w = G * 0.8;
    const h = w * 0.6;
    right.push({
      y: ym,
      height: h + style.label * 1.6 + style.detail * 2.6,
      draw: (yy) =>
        `<g class="lod-2"><path class="leader" d="M${n(cx(p) + bar)} ${n(ym)} H${n(width - G * 0.92)} V${n(yy + h / 2)}"/>${image(pic, width - G * 0.88, yy, w, h, "pic")}<text class="callout-title" x="${n(width - G * 0.88)}" y="${n(yy + h + style.label * 0.95)}" font-size="${n(style.label * 0.8)}">${esc(`${fm.title}, ${fm.year}`)}</text>${show(3) ? wrap(fm.note, width - G * 0.88, yy + h + style.label * 1.3 + style.detail, w, style.detail, "lod-3 callout-note", 2) : ""}</g>`,
    });
  }

  if (show(1)) out.push(`<g class="margin">${stack(left, chartTop)}</g>`);
  if (show(2)) out.push(`<g class="margin">${stack(right, chartTop)}</g>`);

  out.push(...bandLabels);

  // Family-line labels and the living, in rows above the chart.
  out.push(lineLabels(lay, style, cx, y, chartTop, show));

  // Legend.
  const legend: string[] = [];
  let lx = G;
  const ly = (y(lay.bottom) ?? 0) + style.label * 2.5;
  const used = new Set(lay.people.flatMap((p) => [slot(p.homes.first), ...(p.homes.later === undefined ? [] : [slot(p.homes.later.country)])]));
  for (let i = 0; i < SLOTS; i++) {
    if (!used.has(i)) continue;
    const label = i === SLOTS - 1 ? "Other or not placed" : countries[i] ?? "";
    legend.push(`<rect class="bar c${i}" x="${n(lx)}" y="${n(ly - style.label * 0.7)}" width="${n(style.label * 1.6)}" height="${n(style.label * 0.7)}" rx="2"/><text class="legend" x="${n(lx + style.label * 2)}" y="${n(ly)}" font-size="${n(style.label * 0.85)}">${esc(label)}</text>`);
    lx += style.label * 2.6 + textWidth(label, style.label * 0.85);
  }
  const keys: [string, string][] = [
    ["link proven", "Proven link"],
    ["link supported", "Supported"],
    ["link traditional", "Traditional"],
    ["link open", "Open"],
    ["link again", "Same ancestor again"],
    ["voyage", "Voyage"],
  ];
  let kx = G;
  const ky = ly + style.label * 1.8;
  for (const [cls, label] of keys) {
    legend.push(`<path class="${cls}" d="M${n(kx)} ${n(ky - style.label * 0.3)} h${n(style.label * 2)}"/><text class="legend" x="${n(kx + style.label * 2.4)}" y="${n(ky)}" font-size="${n(style.label * 0.85)}">${label}</text>`);
    kx += style.label * 3 + textWidth(label, style.label * 0.85);
  }
  legend.push(`<text class="legend muted" x="${n(kx + style.label)}" y="${n(ky)}" font-size="${n(style.label * 0.85)}">Faded ends: year estimated.</text>`);
  if (style.only !== undefined) push(1, `<g class="legend-box lod-1">${legend.join("")}</g>`);

  const defs = `<defs><linearGradient id="fade-down" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--ll-bg, #fff)" stop-opacity="0.85"/><stop offset="1" stop-color="var(--ll-bg, #fff)" stop-opacity="0"/></linearGradient><linearGradient id="fade-up" x1="0" x2="0" y1="1" y2="0"><stop offset="0" stop-color="var(--ll-bg, #fff)" stop-opacity="0.85"/><stop offset="1" stop-color="var(--ll-bg, #fff)" stop-opacity="0"/></linearGradient></defs>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(width)} ${n(height)}" ${attrs}>${defs}<g class="viewport">${out.join("\n")}</g></svg>`;
  return { svg, width, height, layout: lay };
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const overlaps = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * The free spot nearest `near` for a `w` by `h` box: tried on a widening ring of steps of a
 * column across and a few years up or down, later (higher) years first, where there are fewer
 * bars. Falls back to the spot itself.
 */
function findSpace(near: { x: number; y: number }, w: number, h: number, busy: readonly Box[], col: number, year: number): { x: number; y: number } {
  const stepY = year * 4;
  for (let r = 1; r < 60; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (const dx of [r - Math.abs(dy), -(r - Math.abs(dy))]) {
        const box = { x: near.x + dx * col + (dx < 0 ? -w : col * 0.6), y: near.y - h / 2 + dy * stepY, w, h };
        if (!busy.some((b) => overlaps(box, b))) return { x: box.x, y: box.y };
      }
    }
  }
  return { x: near.x + col, y: near.y - h / 2 };
}

function star(x: number, y: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${n(x + rr * Math.cos(a))},${n(y + rr * Math.sin(a))}`);
  }
  return `<polygon points="${pts.join(" ")}"/>`;
}

/** Text cut to fit `room` units, with an ellipsis; empty when not even a word fits. */
function fit(text: string, room: number, size: number): string {
  if (textWidth(text, size) <= room) return text;
  const chars = Math.floor(room / (size * 0.52)) - 1;
  return chars < 6 ? "" : `${text.slice(0, chars).trimEnd()}…`;
}

/** Text wrapped into at most `lines` lines of `width` units. */
function wrap(text: string, x: number, y: number, width: number, size: number, cls: string, lines: number): string {
  const per = Math.max(8, Math.floor(width / (size * 0.5)));
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if ((line + " " + word).trim().length > per) {
      out.push(line);
      line = word;
    } else line = (line + " " + word).trim();
  }
  if (line !== "") out.push(line);
  const shown = out.slice(0, lines);
  if (out.length > lines && shown.length > 0) shown[shown.length - 1] = `${shown[shown.length - 1] ?? ""}…`;
  return `<text class="${cls}" x="${n(x)}" y="${n(y)}" font-size="${n(size)}">${shown
    .map((l, i) => `<tspan x="${n(x)}" dy="${i === 0 ? 0 : n(size * 1.25)}">${esc(l)}</tspan>`)
    .join("")}</text>`;
}

/**
 * The root and their parents by name above the chart, and under it the family lines: a bracket
 * over the columns of each grandparent's and great-grandparent's ancestry, with their surname.
 */
function lineLabels(
  lay: Layout,
  style: Style,
  cx: (p: Placed) => number,
  y: ScaleLinear<number, number>,
  chartTop: number,
  show: (l: Level) => boolean,
): string {
  if (!show(1)) return "";
  const out: string[] = [];
  const W = style.column;
  for (const [i, gen] of [0, 1].entries()) {
    const size = style.label * (gen === 0 ? 1.25 : 1);
    const ry = chartTop - style.label * (gen === 0 ? 3.6 : 1.6);
    let next = -Infinity;
    for (const p of lay.people.filter((q) => q.person.generation === gen).sort((a, b) => cx(a) - cx(b))) {
      const w = textWidth(p.person.name, size);
      const x = Math.max(cx(p) - w / 2, next);
      next = x + w + size;
      const living = p.person.living && p.person.born === null;
      const barTop = living ? chartTop - style.label * 0.4 : y(p.span.to) ?? chartTop;
      if (i > 0 || !living) out.push(`<path class="leader" d="M${n(x + w / 2)} ${n(ry + size * 0.3)} L${n(cx(p))} ${n(barTop)}"/>`);
      out.push(`<text class="line-label keep declutter${living ? " living" : ""}" data-p="${gen === 0 ? 0 : 2}" style="--fs:${n(size)}" x="${n(x + w / 2)}" y="${n(ry)}" text-anchor="middle" font-size="${n(size)}">${esc(p.person.name)}</text>`);
    }
  }
  const base = (y(lay.bottom) ?? 0) - style.label * 0.2;
  for (const [i, gen] of [3, 2].entries()) {
    const size = style.label * (gen === 2 ? 1.1 : 0.95);
    const ry = base - i * style.label * 2.2;
    for (const p of lay.people.filter((q) => q.person.generation === gen)) {
      const x0 = style.gutter + p.range[0] * W + W * 0.15;
      const x1 = style.gutter + (p.range[1] + 1) * W - W * 0.15;
      const label = surname(p.person.name);
      out.push(`<path class="bracket${gen === 3 ? " near" : ""}" d="M${n(x0)} ${n(ry - size * 1.3)} v${n(size * 0.4)} H${n(x1)} v${n(-size * 0.4)}"/>`);
      out.push(`<text class="line-label keep declutter${gen === 3 ? " near" : ""}" data-p="${gen === 2 ? 1 : 3}" style="--fs:${n(size)}" x="${n((x0 + x1) / 2)}" y="${n(ry)}" text-anchor="middle" font-size="${n(size)}">${esc(label)}</text>`);
    }
  }
  return `<g class="lines lod-1">${out.join("")}</g>`;
}
