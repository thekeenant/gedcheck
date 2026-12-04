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
import { familyLines, surname } from "./lines.ts";
import type { Again, WebData, WebEra, WebMoment, WebPerson, WebPlace, WebPortrait, WebVoyage } from "./web.ts";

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


/** The country a person was living in during `year`. */
function countryAt(p: Placed, year: number): string {
  const later = p.homes.later;
  return later !== undefined && year >= later.year ? later.country : p.homes.first;
}

/** Where an era or event reached this person, or null: alive then, and in one of its places.
 * A country counts for the whole life; a town or county counts when the records place them
 * there near those years (a residence or census within ten years, a birth up to fifteen years
 * before, a death up to twenty-five years after). */
export function reached(era: Era, p: Placed): string | null {
  if (p.person.living && p.person.born === null) return null;
  if (p.span.to < era.from || p.span.from > era.to) return null;
  const home = countryAt(p, era.from);
  if (era.places.length === 0) return home;
  const near: { text: string; label: string }[] = [
    { text: countryAt(p, era.from), label: countryAt(p, era.from) },
    { text: countryAt(p, era.to), label: countryAt(p, era.to) },
  ];
  // The first part of the place that names a town, not a street address or house number.
  const town = (text: string): string => {
    const parts = text.split(",").map((x) => x.trim()).filter((x) => x !== "");
    return parts.find((x) => !/\d/.test(x)) ?? parts[parts.length - 1] ?? text;
  };
  for (const h of p.person.homes) {
    if (h.year >= era.from - 10 && h.year <= era.to + 10) near.push({ text: `${h.place.text}, ${h.place.region ?? ""}`, label: town(h.place.text) });
  }
  const born = p.person.born;
  if (born?.place && born.low >= era.from - 15 && born.low <= era.to) near.push({ text: `${born.place.text}, ${born.place.region ?? ""}`, label: town(born.place.text) });
  const died = p.person.died;
  if (died?.place && died.low >= era.from && died.low <= era.to + 25) near.push({ text: `${died.place.text}, ${died.place.region ?? ""}`, label: town(died.place.text) });
  for (const want of era.places) {
    const w = want.toLowerCase();
    const hit = near.find((t) => t.text.toLowerCase() === w || t.text.toLowerCase().includes(w));
    if (hit !== undefined) return hit.label;
  }
  return null;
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
  /** For the page's script (a poster has none). */
  web: WebData | null;
  width: number;
  height: number;
  layout: Layout;
}

/** A crop box in image pixels at 3:4, around the head: the stored crop, else the picture's top. */
export function portraitBox(p: WebPortrait): { x: number; y: number; w: number; h: number } {
  const aspect = 3 / 4;
  let { x, y, w, h } = p.crop === null
    ? { x: 0, y: 0, w: p.width, h: p.height }
    : { x: (p.crop.x / 1000) * p.width, y: (p.crop.y / 1000) * p.height, w: (p.crop.w / 1000) * p.width, h: (p.crop.h / 1000) * p.height };
  // Widen or heighten the box around its centre to 3:4, then keep it inside the picture.
  const cxm = x + w / 2;
  const cym = p.crop === null ? y : y + h / 2;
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
  x = Math.min(Math.max(cxm - w / 2, 0), p.width - w);
  y = p.crop === null ? 0 : Math.min(Math.max(cym - h / 2, 0), p.height - h);
  return { x, y, w, h };
}

/** The chart. `attrs` goes on the root `<svg>` element. */
export function draw(data: Lifelines, style: Style, attrs = ""): Drawn {
  const lay = layout(data, style.generations);
  // The page writes text, pictures and the eras itself, at screen size; a poster draws them.
  const web = style.only === undefined;
  const show = (level: Level): boolean => style.only === undefined || level <= style.only;
  const countries = countryOrder(data);
  const slot = (c: string): number => {
    const i = countries.indexOf(c);
    return i < 0 || i >= SLOTS - 1 ? SLOTS - 1 : i;
  };
  const { column: W, gutter: G } = style;
  const header = style.label * (web ? 7 : 6) + (style.title === undefined ? 0 : style.label * 4);
  const chartTop = header;
  const y: ScaleLinear<number, number> = scaleLinear()
    .domain([lay.top, lay.bottom])
    .range([chartTop, chartTop + (lay.top - lay.bottom) * style.year]);
  const width = G * 2 + lay.columns * W;
  const footer = style.label * (web ? 6 : 7);
  const height = (y(lay.bottom) ?? 0) + footer;
  const cx = (p: Placed): number => G + (p.column + 0.5) * W;
  const bar = Math.max(2, W * 0.26);
  const out: string[] = [];
  const push = (level: Level, s: string): void => {
    if (show(level)) out.push(s);
  };
  const history = data.history;

  // Title block.
  if (style.title !== undefined) {
    push(1, `<text class="title lod-1" x="${n(G)}" y="${n(style.label * 2.6)}" font-size="${n(style.label * 2.2)}">${esc(style.title)}</text>`);
    const subtitle = `${lay.people.length} people${style.generations === undefined ? "" : `, ${style.generations} generations`}, ${lay.bottom}–${lay.top}. Each bar is a life; the newest generation is at the top.`;
    push(1, `<text class="subtitle lod-1" x="${n(G)}" y="${n(style.label * 4.2)}" font-size="${n(style.label * 0.9)}">${esc(subtitle)}</text>`);
  }

  // A rule every 50 years; a poster labels them at both edges, the page pins its own axis.
  const axis: string[] = [];
  for (let yr = Math.ceil(lay.bottom / 50) * 50; yr <= lay.top; yr += 50) {
    const yy = n(y(yr) ?? 0);
    const major = yr % 100 === 0;
    axis.push(`<line class="grid${major ? " major" : ""}" x1="${n(web ? 0 : G * 0.55)}" x2="${n(web ? width : width - G * 0.55)}" y1="${yy}" y2="${yy}"/>`);
    if (!web) {
      const fs = n(style.label * 0.85);
      axis.push(`<text class="axis" x="2" y="${yy}" font-size="${fs}" dy="-0.3em">${yr}</text>`);
      axis.push(`<text class="axis" x="${n(width - 2)}" y="${yy}" font-size="${fs}" text-anchor="end" dy="-0.3em">${yr}</text>`);
    }
  }
  push(1, `<g class="lod-1">${axis.join("")}</g>`);

  // Era bands: a faint tint over the columns of the people each reached. A poster titles them
  // in the left margin; the page lists the ones in view beside the chart.
  const left: Callout[] = [];
  const right: Callout[] = [];
  const webEras: WebEra[] = [];
  (history?.eras ?? []).forEach((era, i) => {
    const where = lay.people.map((p) => [p, reached(era, p)] as const).filter((h): h is readonly [Placed, string] => h[1] !== null);
    const hit = where.map(([p]) => p);
    if (hit.length === 0) return;
    const key = `e${i}`;
    webEras.push({ key, kind: "era", from: era.from, to: era.to, x0: 0, x1: 0, title: era.title, short: era.short, note: era.note, people: where.map(([p, place]) => ({ id: p.person.id, place })) });
    const x0 = G + Math.min(...hit.map((p) => p.column)) * W;
    const x1 = G + (Math.max(...hit.map((p) => p.column)) + 1) * W;
    const top = y(era.to + 1) ?? 0;
    const bottom = y(era.from) ?? 0;
    const h = Math.max(bottom - top, style.year * 2);
    push(1, `<rect class="era lod-1" data-era="${key}" x="${n(x0)}" y="${n(top)}" width="${n(x1 - x0)}" height="${n(h)}"><title>${esc(`${era.title}, ${era.from}–${era.to}. ${era.note}`)}</title></rect><path class="era-edge lod-1" data-era="${key}" d="M${n(x0)} ${n(top)} H${n(x1)} M${n(x0)} ${n(top + h)} H${n(x1)}"/>`);
    const last = webEras[webEras.length - 1];
    if (last !== undefined && last.key === key) {
      last.x0 = x0;
      last.x1 = x1;
    }
    if (web) return;
    const textW = G * 0.8;
    const noteLines = era.note === "" || !show(3) ? 0 : 3;
    left.push({
      y: top + h / 2,
      height: style.label * 2.4 + noteLines * style.detail * 1.25,
      draw: (yy) => {
        const x = G * 0.08;
        const parts = [
          `<text class="era-title" x="${n(x)}" y="${n(yy + style.label)}" font-size="${n(style.label)}">${esc(era.title)}</text>`,
          `<text class="era-years" x="${n(x)}" y="${n(yy + style.label * 2)}" font-size="${n(style.label * 0.75)}">${era.from === era.to ? era.from : `${era.from}–${era.to}`}</text>`,
          `<path class="leader" d="M${n(x + textW)} ${n(yy + style.label * 0.6)} H${n(x0)} V${n(top + h / 2)}"/>`,
        ];
        if (noteLines > 0) parts.push(wrap(era.note, x, yy + style.label * 2.4 + style.detail * 1.3, textW, style.detail, "era-note lod-3", 3));
        return parts.join("");
      },
    });
  });

  // Links: each parent joins the child's bar where the child is born. A parent reached a second
  // time is not drawn again; the page's card says where they are.
  const curve = linkHorizontal<{ source: [number, number]; target: [number, number] }, [number, number]>();
  for (const l of lay.links) {
    if (l.again) continue;
    if (l.child.person.living && l.child.person.born === null) continue;
    const attrsOf = `data-child="${esc(l.child.person.id)}" data-parent="${esc(l.parent.person.id)}" data-label="${l.label}"`;
    if (l.parent.person.living && l.parent.person.born === null) {
      // A living parent has no bar: the link runs from their name above the chart.
      const d = curve({ source: [cx(l.parent), chartTop - style.label * 0.4], target: [cx(l.child), y(l.child.span.to) ?? 0] });
      if (d !== null) push(1, `<path class="link ${l.label} lod-1" ${attrsOf} d="${d}"/>`);
      continue;
    }
    const yb = y(l.child.span.from) ?? 0;
    const parentEnd = y(Math.max(l.parent.span.from, Math.min(l.parent.span.to, l.child.span.from))) ?? 0;
    const d = curve({ source: [cx(l.parent), parentEnd + style.year * 0.5], target: [cx(l.child), yb] });
    if (d !== null) push(1, `<path class="link ${l.label} lod-1" ${attrsOf} d="${d}"/>`);
  }

  // Bars, coloured by country; a voyage that changed the country is a ship mark on the bar.
  const markers: string[] = [];
  const people: WebPerson[] = [];
  const webMoments: WebMoment[] = [];
  const voyagesByKey = new Map<string, { year: number; pic: Picture | undefined; ship: string | undefined; note: string | null; route: string; people: Placed[] }>();
  for (const p of lay.people) {
    const x = cx(p);
    const living = p.person.living;
    const yTo = y(p.span.to) ?? 0;
    const yFrom = y(p.span.from) ?? 0;
    const details = [
      p.person.born?.place?.text === undefined ? "" : `b. ${p.person.born.place.text}`,
      p.person.occupation ?? "",
      p.person.died?.place?.text === undefined ? "" : `d. ${p.person.died.place.text}`,
    ].filter((t) => t !== "");
    const again: Again[] = [];
    for (const [rel, link] of [["father", p.person.father], ["mother", p.person.mother]] as const) {
      const l = link === null ? undefined : lay.links.find((k) => k.child === p && k.parent.person.id === link.id);
      if (l?.again === true) again.push({ rel, id: l.parent.person.id, name: l.parent.person.name });
    }
    if (web) {
      const place = p.person.born?.place ?? p.person.died?.place ?? null;
      people.push({
        id: p.person.id,
        x,
        // The living with no dates have no bar. The nearest generations are named above the
        // chart; anyone further back the records leave without a death sits at their
        // generation's estimated years, by name only.
        top: living && p.person.born === null ? (p.person.generation <= 2 ? chartTop - style.label * 2.2 : y(Math.min(p.span.to, p.span.from + 60)) ?? yTo) : yTo,
        bottom: living && p.person.born === null ? (p.person.generation <= 2 ? chartTop - style.label * 0.6 : yFrom) : yFrom,
        name: p.person.name,
        years: years(p),
        detail: details.join(" · "),
        place: place === null ? "" : place.region === null ? place.country : `${place.region}, ${place.country}`,
        gen: p.person.generation,
        page: p.person.page ?? "",
        estFrom: !p.span.fromKnown,
        estTo: !p.span.toKnown && !living,
        living,
        from: p.span.from,
        to: p.span.to,
        portrait: p.person.portrait,
        father: p.person.father,
        mother: p.person.mother,
        again,
      });
    }
    if (living && p.person.born === null) continue;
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
    const fade = Math.min(style.year * 8, yFrom - yTo);
    if (!p.span.toKnown && !living) parts.push(`<rect class="est" data-est="to" x="${n(x - bar / 2 - 0.5)}" y="${n(yTo - 0.5)}" width="${n(bar + 1)}" height="${n(fade + 0.5)}" fill="url(#fade-down)"/>`);
    if (!p.span.fromKnown) parts.push(`<rect class="est" data-est="from" x="${n(x - bar / 2 - 0.5)}" y="${n(yFrom - fade)}" width="${n(bar + 1)}" height="${n(fade + 0.5)}" fill="url(#fade-up)"/>`);
    if (living) parts.push(`<path class="arrow" d="M${n(x - bar)} ${n(yTo + bar)} L${n(x)} ${n(yTo - bar * 0.4)} L${n(x + bar)} ${n(yTo + bar)}"/>`);
    const tip = `${p.person.name}${years(p) === "" ? "" : `, ${years(p)}`}`;
    const href = p.person.page ?? "";
    push(1, `<a class="person lod-1" data-id="${esc(p.person.id)}"${href === "" || web ? "" : ` href="${esc(href)}"`}><title>${esc(tip)}</title>${parts.join("")}</a>`);

    // On a poster, the name and years down the bar, then the details at Full.
    if (!web) {
      const room = yFrom - yTo - style.year * 2;
      const tx = x + bar / 2 + style.name * 0.25;
      const ty = yTo + style.year;
      const name = fit(`${p.person.name}  ${years(p)}`, room + style.year * 3, style.name);
      if (name !== "") push(2, `<text class="name lod-2" font-size="${n(style.name)}" transform="translate(${n(tx)} ${n(ty)}) rotate(90)" dy="0.8em">${esc(name)}</text>`);
      const used = textWidth(name, style.name) + style.name;
      const detail = fit(details.join(" · "), room - used, style.detail);
      if (detail !== "") push(3, `<text class="detail lod-3" font-size="${n(style.detail)}" transform="translate(${n(tx)} ${n(ty + used)}) rotate(90)" dy="1.1em">${esc(detail)}</text>`);
    }

    // Military service (a star) and land (a field) on the bar; the page writes what each was.
    p.person.moments.forEach((m, mi) => {
      if (m.kind === "voyage") return;
      // On the bar always: a year outside the life drawn is a data problem, kept to its end.
      const ym = y(Math.min(Math.max(m.year, p.span.from), p.span.to)) ?? 0;
      const key = `${p.person.id}-${mi}`;
      const shape = m.kind === "military" ? star(x, ym, Math.min(bar * 1.5, 6)) : field(x, ym, Math.min(bar * 1.3, 5));
      const what = m.what ?? m.title;
      markers.push(`<g class="moment ${m.kind} lod-1" data-moment="${esc(key)}"><title>${esc(`${p.person.name}: ${what}, ${m.year}`)}</title>${shape}</g>`);
      webMoments.push({ key, person: p.person.id, kind: m.kind, year: m.year, bound: m.bound, x, y: ym, what: m.what ?? "", note: m.note ?? "", place: m.place?.text ?? "", source: m.source ?? "" });
    });
    // One voyage per person: an emigration and an arrival within a year are the same crossing.
    const crossings: Moment[][] = [];
    for (const m of p.person.moments.filter((q) => q.kind === "voyage")) {
      const same = crossings.find((c) => c.some((o) => Math.abs(o.year - m.year) <= 1));
      if (same !== undefined) same.push(m);
      else crossings.push([m]);
    }
    for (const c of crossings) {
      const pic = c.flatMap((m) => m.pictures)[0];
      const cites = c.flatMap((m) => m.cites);
      const ship = history?.ships.find((sc) => cites.includes(sc.source))?.ship;
      const note = c.map((m) => m.note).find((t) => t !== null && /ship|steamer|on the /i.test(t)) ?? c.map((m) => m.note).find((t) => t !== null) ?? null;
      const town = (m: Moment | undefined): string => m?.place?.text.split(",")[0]?.replace(/\s*\(.*\)$/, "").trim() ?? "";
      const fromTown = town(c.find((m) => m.title === "Emigrated"));
      const toTown = town(c.find((m) => m.title === "Arrived"));
      const route = fromTown !== "" && toTown !== "" ? `${fromTown} → ${toTown}` : fromTown !== "" ? `from ${fromTown}` : toTown !== "" ? `to ${toTown}` : "";
      const key = pic?.file ?? (ship === undefined ? `${p.person.id}-${c[0]?.year ?? 0}` : `${ship}-${c[0]?.year ?? 0}`);
      const year = Math.min(...c.map((m) => m.year));
      const v = voyagesByKey.get(key);
      if (v === undefined) voyagesByKey.set(key, { year, pic, ship, note, route, people: [p] });
      else {
        v.people.push(p);
        if (v.route === "") v.route = route;
      }
      push(1, `<g class="voyage-mark lod-1" data-voyage="${esc(key)}">${ship_(x, y(Math.min(Math.max(year, p.span.from), p.span.to)) ?? 0, Math.min(bar * 1.4, 6))}</g>`);
    }
  }

  // Each voyage on a poster: the ship's picture when the records hold one of that very ship,
  // its name when known and who sailed, put in the nearest free space, with a leader to each
  // sailor's bar. The page places these itself, at screen size.
  // The era and event margins of a poster are kept for their labels.
  const taken: Box[] = web
    ? []
    : [
        { x: -1e6, y: -1e6, w: 1e6 + G, h: 2e6 },
        { x: width - G, y: -1e6, w: 1e6, h: 2e6 },
        // The names above the chart, and the family lines and key under it.
        { x: -1e6, y: -1e6, w: 2e6, h: 1e6 + chartTop },
        { x: -1e6, y: (y(lay.bottom) ?? 0) - style.label * 4.6, w: 2e6, h: 1e6 },
      ];
  const bars: Box[] = lay.people
    .filter((q) => !(q.person.living && q.person.born === null))
    .map((q) => ({ x: cx(q) - W * 0.5, y: y(q.span.to) ?? 0, w: W, h: (y(q.span.from) ?? 0) - (y(q.span.to) ?? 0) }));
  const sorted = [...voyagesByKey.entries()].sort(([, a], [, b]) => (a.pic === undefined ? 1 : 0) - (b.pic === undefined ? 1 : 0) || a.year - b.year);
  const webVoyages: WebVoyage[] = [];
  for (const [key, v] of sorted) {
    const first = v.people[0];
    if (first === undefined) continue;
    const names = v.people.length > 2 ? `${first.person.name} and ${v.people.length - 1} others` : v.people.map((q) => q.person.name).join(" and ");
    const yv = y(v.year) ?? 0;
    if (web) {
      webVoyages.push({ key, year: v.year, x: cx(first), y: yv, people: v.people.map((q) => q.person.id), names, ship: v.ship ?? "", route: v.route, note: v.note ?? "", picture: v.pic ?? null });
      continue;
    }
    const w = v.pic === undefined ? W * 6 : W * 7;
    const h = v.pic === undefined ? 0 : w * 0.62;
    const title = v.ship === undefined ? `Sailed ${v.year}` : `Sailed ${v.year}, ${v.ship.replace(/^SS /, "")}`;
    const nameSize = style.detail;
    const titleSize = style.name * 0.85;
    const nameLines = Math.min(3, Math.ceil(textWidth(names, nameSize) / w));
    const boxH = h + titleSize * 1.4 + nameLines * nameSize * 1.25 + (show(3) && v.route !== "" ? nameSize * 1.4 : 0);
    const at = findSpace({ x: cx(first), y: yv }, w, boxH, [...bars, ...taken], W, style.year);
    taken.push({ x: at.x - 2, y: at.y - 2, w: w + 4, h: boxH + 4 });
    const leaders = v.people.map((q) => `<path class="leader ship-leader" d="M${n(cx(q))} ${n(yv)} L${n(at.x + (cx(q) < at.x ? 0 : w))} ${n(at.y + Math.max(h, titleSize) / 2)}"/>`).join("");
    const picture = v.pic === undefined ? "" : image(v.pic, at.x, at.y, w, h, "pic");
    const t1 = `<text class="callout-title" x="${n(at.x)}" y="${n(at.y + h + titleSize * 1.05)}" font-size="${n(titleSize)}">${esc(title)}</text>`;
    const t2 = wrap(names, at.x, at.y + h + titleSize * 1.4 + nameSize, w, nameSize, "callout-names", 3);
    const t3 = show(3) && v.route !== "" ? `<text class="callout-note lod-3" x="${n(at.x)}" y="${n(at.y + h + titleSize * 1.4 + nameLines * nameSize * 1.25 + nameSize)}" font-size="${n(nameSize)}">${esc(v.route)}</text>` : "";
    push(2, `<g class="lod-2 voyage-callout"><rect class="callout-bg" x="${n(at.x - 1)}" y="${n(at.y - 1)}" width="${n(w + 2)}" height="${n(boxH + 2)}"/>${leaders}${picture}${t1}${t2}${t3}</g>`);
  }

  // Portraits on a poster: head and shoulders at 3:4 beside the bar in its adult years, in free
  // space, nearest generations first. The page places its own.
  if (!web) {
    const faceW = style.only === 1 ? W * 2.4 : W * 3;
    const faceH = (faceW * 4) / 3;
    for (const p of [...lay.people].sort((a, b) => a.person.generation - b.person.generation)) {
      const pic = p.person.portrait;
      if (pic === null) continue;
      const adult = Math.min(p.span.from + 30, (p.span.from + p.span.to) / 2);
      const near = { x: cx(p), y: y(adult) ?? 0 };
      const at = findSpace(near, faceW, faceH, [...bars.filter((b) => Math.abs(b.x + W / 2 - near.x) > 1), ...taken], W, style.year);
      taken.push({ x: at.x - 2, y: at.y - 2, w: faceW + 4, h: faceH + 4 });
      const box = portraitBox(pic);
      const id = `face-${esc(p.person.id)}`;
      const leader = at.x > near.x ? `M${n(near.x)} ${n(near.y)} L${n(at.x)} ${n(at.y + faceH / 2)}` : `M${n(near.x)} ${n(near.y)} L${n(at.x + faceW)} ${n(at.y + faceH / 2)}`;
      push(1, `<g class="face lod-1"><path class="leader" d="${leader}"/><clipPath id="${id}"><rect x="${n(at.x)}" y="${n(at.y)}" width="${n(faceW)}" height="${n(faceH)}" rx="${n(faceW * 0.08)}"/></clipPath><g clip-path="url(#${id})"><svg x="${n(at.x)}" y="${n(at.y)}" width="${n(faceW)}" height="${n(faceH)}" viewBox="${n(box.x)} ${n(box.y)} ${n(box.w)} ${n(box.h)}" preserveAspectRatio="xMidYMid slice"><image href="${esc(pic.file)}" width="${pic.width}" height="${pic.height}"/></svg></g><rect class="frame" x="${n(at.x)}" y="${n(at.y)}" width="${n(faceW)}" height="${n(faceH)}" rx="${n(faceW * 0.08)}"/></g>`);
    }
  }
  out.push(...markers);

  // Events from the history file: a tick on each bar they reached; a poster titles them on the
  // right, the page lists them with the eras.
  (history?.events ?? []).forEach((ev, i) => {
    const where = lay.people.map((p) => [p, reached(ev, p)] as const).filter((h): h is readonly [Placed, string] => h[1] !== null);
    const hit = where.map(([p]) => p);
    if (hit.length === 0) return;
    const key = `v${i}`;
    // One thin line at the year across everyone it reached, not a tick on each.
    const xs = hit.map((p) => cx(p));
    const x0 = Math.min(...xs) - bar * 2;
    const x1 = Math.max(...xs) + bar * 2;
    webEras.push({ key, kind: "event", from: ev.from, to: ev.to, x0, x1, title: ev.title, short: ev.short, note: ev.note, people: where.map(([p, place]) => ({ id: p.person.id, place })) });
    const ye = y(ev.from) ?? 0;
    push(2, `<line class="event-line lod-2" data-era="${key}" x1="${n(x0)}" x2="${n(x1)}" y1="${n(ye)}" y2="${n(ye)}"/>`);
    if (web || !show(2)) return;
    const w = G * 0.8;
    right.push({
      y: ye,
      height: style.label * 1.9 + (show(3) && ev.note !== "" ? style.detail * 3.8 : 0),
      draw: (yy) =>
        `<g class="event"><text class="event-title" x="${n(width - G * 0.88)}" y="${n(yy + style.label * 0.8)}" font-size="${n(style.label * 0.85)}">${esc(ev.title)}</text><text class="era-years" x="${n(width - G * 0.88)}" y="${n(yy + style.label * 1.65)}" font-size="${n(style.label * 0.7)}">${ev.from === ev.to ? ev.from : `${ev.from}–${ev.to}`}</text>${show(3) && ev.note !== "" ? wrap(ev.note, width - G * 0.88, yy + style.label * 1.9 + style.detail * 1.2, w, style.detail, "lod-3 callout-note", 3) : ""}<path class="leader" d="M${n(width - G * 0.92)} ${n(yy + style.label * 0.5)} H${n(width - G)}"/></g>`,
    });
  });

  // Places and things from the history file, for one ancestor each, with a picture: a poster
  // puts them in the right margin, the page beside the bar. One without a picture is waiting for
  // a decision and is not drawn.
  const webPlaces: WebPlace[] = [];
  (history?.family ?? []).forEach((fm, i) => {
    const p = lay.byId.get(fm.person.replaceAll("@", ""));
    const pic = fm.image;
    if (p === undefined || pic === null) return;
    const ym = y(Math.min(Math.max(fm.year, p.span.from), p.span.to)) ?? 0;
    if (web) {
      webPlaces.push({ key: `f${i}`, person: p.person.id, year: fm.year, x: cx(p), y: ym, title: fm.title, note: fm.note, picture: pic });
      return;
    }
    if (!show(2)) return;
    // Beside the bar in free space, like the voyages, with a leader.
    const w = W * 5;
    const h = w * 0.66;
    const titleSize = style.detail * 1.1;
    const boxH = h + titleSize * 1.5;
    const at = findSpace({ x: cx(p), y: ym }, w, boxH, [...bars, ...taken], W, style.year);
    taken.push({ x: at.x - 2, y: at.y - 2, w: w + 4, h: boxH + 4 });
    const leader = `<path class="leader" d="M${n(cx(p))} ${n(ym)} L${n(at.x + (cx(p) < at.x ? 0 : w))} ${n(at.y + h / 2)}"/>`;
    push(2, `<g class="lod-2 place-callout"><rect class="callout-bg" x="${n(at.x - 1)}" y="${n(at.y - 1)}" width="${n(w + 2)}" height="${n(boxH + 2)}"/>${leader}${image(pic, at.x, at.y, w, h, "pic")}<text class="callout-title" x="${n(at.x)}" y="${n(at.y + h + titleSize * 1.1)}" font-size="${n(titleSize)}">${esc(fit(fm.title, w, titleSize))}</text></g>`);
  });

  if (!web) {
    out.push(`<g class="margin">${stack(left, chartTop)}</g>`);
    if (show(2)) out.push(`<g class="margin">${stack(right, chartTop)}</g>`);
  }

  // Family-line labels and the living, above and under a poster's chart.
  if (!web) out.push(lineLabels(lay, style, cx, y, chartTop, show));

  // A poster's key.
  if (!web) {
    const legend: string[] = [];
    let lx = G;
    const ly = (y(lay.bottom) ?? 0) + style.label * 2.5;
    for (const { slot: i, label } of legendOf(data, lay)) {
      legend.push(`<rect class="bar c${i}" x="${n(lx)}" y="${n(ly - style.label * 0.7)}" width="${n(style.label * 1.6)}" height="${n(style.label * 0.7)}" rx="2"/><text class="legend" x="${n(lx + style.label * 2)}" y="${n(ly)}" font-size="${n(style.label * 0.85)}">${esc(label)}</text>`);
      lx += style.label * 2.6 + textWidth(label, style.label * 0.85);
    }
    const keys: [string, string][] = [
      ["link proven", "Parent link proven by a record"],
      ["link supported", "Supported by several records"],
      ["link traditional", "From family tradition or a compiled book"],
      ["link open", "Not yet settled"],
    ];
    let kx = G;
    const ky = ly + style.label * 1.8;
    for (const [cls, label] of keys) {
      legend.push(`<path class="${cls}" d="M${n(kx)} ${n(ky - style.label * 0.3)} h${n(style.label * 2)}"/><text class="legend" x="${n(kx + style.label * 2.4)}" y="${n(ky)}" font-size="${n(style.label * 0.85)}">${label}</text>`);
      kx += style.label * 3 + textWidth(label, style.label * 0.85);
    }
    legend.push(`<g class="voyage-mark">${ship_(kx + style.label, ky - style.label * 0.3, style.label * 0.6)}</g><text class="legend" x="${n(kx + style.label * 2)}" y="${n(ky)}" font-size="${n(style.label * 0.85)}">A voyage; the bar's colour changes with the country</text>`);
    legend.push(`<text class="legend" x="${n(G)}" y="${n(ky + style.label * 1.6)}" font-size="${n(style.label * 0.85)}">A faded end means the year is estimated. Tinted bands are the eras in the margin, over the people they reached.</text>`);
    push(1, `<g class="legend-box lod-1">${legend.join("")}</g>`);
  }

  const defs = `<defs><linearGradient id="fade-down" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--ll-bg, #fff)" stop-opacity="0.85"/><stop offset="1" stop-color="var(--ll-bg, #fff)" stop-opacity="0"/></linearGradient><linearGradient id="fade-up" x1="0" x2="0" y1="1" y2="0"><stop offset="0" stop-color="var(--ll-bg, #fff)" stop-opacity="0.85"/><stop offset="1" stop-color="var(--ll-bg, #fff)" stop-opacity="0"/></linearGradient></defs>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(width)} ${n(height)}" ${attrs}>${defs}<g class="viewport">${out.join("\n")}</g></svg>`;
  const webData: WebData | null = web
    ? { top: lay.top, bottom: lay.bottom, chartTop, yearUnit: style.year, column: W, width, height, root: data.root, people, voyages: webVoyages, places: webPlaces, moments: webMoments, lines: familyLines(lay, cx, W), eras: webEras.sort((a, b) => a.from - b.from), countries: legendOf(data, lay) }
    : null;
  return { svg, web: webData, width, height, layout: lay };
}

/** A small field: a square of furrows, centred on (x, y). */
function field(x: number, y: number, r: number): string {
  return `<rect x="${n(x - r)}" y="${n(y - r)}" width="${n(r * 2)}" height="${n(r * 2)}" rx="${n(r * 0.2)}"/><path class="furrow" d="M${n(x - r)} ${n(y - r / 3)} H${n(x + r)} M${n(x - r)} ${n(y + r / 3)} H${n(x + r)} M${n(x)} ${n(y - r)} V${n(y + r)}"/>`;
}

/** A small ship: hull and mast, centred on (x, y). */
function ship_(x: number, y: number, r: number): string {
  return `<path d="M${n(x - r)} ${n(y)} h${n(r * 2)} l${n(-r * 0.35)} ${n(r * 0.55)} h${n(-r * 1.3)} Z M${n(x)} ${n(y - r * 0.95)} v${n(r * 0.95)} M${n(x)} ${n(y - r * 0.9)} l${n(r * 0.6)} ${n(r * 0.7)} h${n(-r * 0.6)}"/>`;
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
      out.push(`<text class="line-label${living ? " living" : ""}" x="${n(x + w / 2)}" y="${n(ry)}" text-anchor="middle" font-size="${n(size)}">${esc(p.person.name)}</text>`);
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
      out.push(`<path class="bracket" d="M${n(x0)} ${n(ry - size * 1.3)} v${n(size * 0.4)} H${n(x1)} v${n(-size * 0.4)}"/>`);
      out.push(`<text class="line-label" x="${n((x0 + x1) / 2)}" y="${n(ry)}" text-anchor="middle" font-size="${n(size)}">${esc(label)}</text>`);
    }
  }
  return `<g class="lines lod-1">${out.join("")}</g>`;
}
