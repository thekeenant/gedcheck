// What the lifelines page hands its browser script, beside the drawing: everything the script
// writes over the chart at screen size (names, faces, ships, the year axis, the eras in view).
// Positions are in the drawing's units.
import type { Crop } from "../../types/generated/Crop.ts";
import type { Label as LinkLabel } from "../../types/generated/Label.ts";
import type { PictureKind } from "../../types/generated/PictureKind.ts";

/** A picture of a person, with the box to show. */
export interface WebPortrait {
  file: string;
  kind: PictureKind;
  width: number;
  height: number;
  crop: Crop | null;
}

/** A parent drawn for another child first (the same ancestor reached twice). */
export interface Again {
  rel: "father" | "mother";
  id: string;
  name: string;
}

export interface WebPerson {
  id: string;
  x: number;
  /** The bar's top (latest year) and bottom (earliest), in drawing units. */
  top: number;
  bottom: number;
  name: string;
  /** "1820–1890", "born 1997", or empty. */
  years: string;
  /** Birth place, occupation, death place. */
  detail: string;
  /** Where they lived, for the card: "Examplevik, Norway". */
  place: string;
  gen: number;
  page: string;
  /** Which ends of the bar are estimated. */
  estFrom: boolean;
  estTo: boolean;
  living: boolean;
  /** The first and last year of the bar, for the eras in view. */
  from: number;
  to: number;
  portrait: WebPortrait | null;
  father: { id: string; label: LinkLabel } | null;
  mother: { id: string; label: LinkLabel } | null;
  again: Again[];
}

export interface WebVoyage {
  key: string;
  year: number;
  x: number;
  y: number;
  people: string[];
  names: string;
  ship: string;
  /** "Hamburg → New York", when the records give both ends. */
  route: string;
  note: string;
  picture: { file: string; credit: string; link: string; title: string } | null;
}

/** A family place or thing with its picture: a farm, a church, a store. */
export interface WebPlace {
  key: string;
  person: string;
  year: number;
  x: number;
  y: number;
  title: string;
  note: string;
  picture: { file: string; credit: string; link: string; title: string };
}

/** Land or service on a bar, with what the record says. */
export interface WebMoment {
  key: string;
  person: string;
  kind: "land" | "military";
  year: number;
  /** The record dates it only before or after the year. */
  bound: "before" | "after" | null;
  x: number;
  y: number;
  /** "Farm bought from a neighbour for $900", or empty. */
  what: string;
  note: string;
  place: string;
  source: string;
}

/** A surname line, for its label and header. */
export interface WebLine {
  key: string;
  surname: string;
  people: string[];
  x0: number;
  x1: number;
  from: number;
  to: number;
  generations: number;
}

export interface WebEra {
  key: string;
  kind: "era" | "event";
  from: number;
  to: number;
  /** An era's band across the chart, in drawing units (0 for an event). */
  x0: number;
  x1: number;
  title: string;
  /** A word or two for the timeline of eras; empty: use the title. */
  short: string;
  note: string;
  /** The people it reached, alive then in one of its places, and where they were. */
  people: { id: string; place: string }[];
}

export interface WebData {
  /** The year at the chart's top and the earliest year drawn. */
  top: number;
  bottom: number;
  /** The drawing's y for the top year, and its units per year. */
  chartTop: number;
  yearUnit: number;
  column: number;
  width: number;
  height: number;
  root: string;
  people: WebPerson[];
  voyages: WebVoyage[];
  places: WebPlace[];
  moments: WebMoment[];
  lines: WebLine[];
  eras: WebEra[];
  /** Country colour slots, for the key. */
  countries: { slot: number; label: string }[];
}
