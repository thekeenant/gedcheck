// Poster sizes: a level and a printed width give the text sizes in points, and from them how
// many columns fit, and so how many generations the poster can show.
import type { Lifelines } from "../../types/generated/Lifelines.ts";
import type { Poster } from "../../types/generated/Poster.ts";
import { generationsThatFit, layout } from "./layout.ts";
import { LEVELS, type Style } from "./svg.ts";

/** The posters made when the history file names none. */
export const DEFAULT_POSTERS: readonly Poster[] = [
  { level: "people", widthCm: 60 },
  { level: "full", widthCm: 120 },
];

/** Points in a centimetre: the SVG's user unit is one point. */
const PT_PER_CM = 72 / 2.54;

export function posters(data: Lifelines): readonly Poster[] {
  const listed = data.history?.posters ?? [];
  return listed.length ? listed : DEFAULT_POSTERS;
}

export function posterFile(p: Poster): string {
  return `lifelines-poster-${p.level}-${p.widthCm}cm.svg`;
}

/**
 * The style for a poster: names at least 9 pt and details at least 6 pt at the printed size,
 * with as many generations as leave each column room for its name.
 */
export function posterStyle(data: Lifelines, p: Poster, title: string): Style {
  const level = LEVELS[p.level];
  const width = p.widthCm * PT_PER_CM;
  const name = 9;
  const detail = 6;
  const label = level === 1 ? 14 : 12;
  const gutter = Math.max(110, width * 0.09);
  // A column holds a bar and a line of names beside it; the overview has no names.
  const minColumn = level === 1 ? 5 : name * 1.55;
  const room = width - gutter * 2;
  const generations = generationsThatFit(data, Math.floor(room / minColumn));
  const columns = layout(data, generations).columns;
  const column = Math.min(room / Math.max(columns, 1), minColumn * 2.5);
  const span = data.year - layout(data, generations).bottom;
  // Tall enough for a name and its years down a 50-year life, and not flatter than 3:2.
  const year = Math.max(level === 1 ? 1.2 : (name * 0.52 * 32) / 50, (width * 0.6) / span);
  return {
    column,
    year,
    name,
    detail,
    label,
    gutter: gutter + (room - columns * column) / 2,
    only: level,
    title,
    generations,
  };
}
