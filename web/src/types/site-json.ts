// The JSON files the Rust build writes for the browser scripts. None of these has a ts-rs type
// yet: each type names the Rust function whose hand-written JSON it describes, and must change
// with it.

import type { Label } from "./generated/Label";

/** A link's evidence label (the generated type from `site::view::Label`). */
export type LinkLabel = Label;

/** A parent: their id and the label on the link to them. */
export type ParentLink = readonly [id: string, label: LinkLabel];

/** One marriage: the spouse, when known, and the children's ids. */
export interface Marriage {
  readonly sp?: string;
  readonly ch: readonly string[];
}

/**
 * One person in `people/people.json`, from `site::browse::people_json`. A living person has
 * only id, name, sex, relationships and `lv`; the person the site is compiled for also has `y`.
 */
export interface PersonEntry {
  readonly id: string;
  /** The name. */
  readonly n: string;
  /** "M" or "F" when known. */
  readonly g?: "M" | "F";
  /** Present (1) for a living person. */
  readonly lv?: 1;
  /** Years, or "born <year>" for the person the site is compiled for. */
  readonly y?: string;
  /** Birthplace, its first two parts. */
  readonly b?: string;
  /** Present (1) when the person has a page. */
  readonly pg?: 1;
  /** The portrait's path from the site root. */
  readonly p?: string;
  /** Father. */
  readonly f?: ParentLink;
  /** Mother. */
  readonly m?: ParentLink;
  readonly fams?: readonly Marriage[];
}

/** A GeoJSON geometry, as `gedcheck geocode` stores a region's outline. */
export interface Geometry {
  readonly type: string;
  readonly coordinates: Coordinates;
}

/** GeoJSON coordinates at any depth. */
export type Coordinates = readonly number[] | readonly Coordinates[];

/** One place in `people/places.json`, from `site::map::place_json`. */
export interface PlaceEntry {
  /** Its id on the Places page. */
  readonly id: string;
  readonly n: string;
  /** The places it is within. */
  readonly w: string;
  readonly lat: number;
  readonly lon: number;
  /** Events in it and under it. */
  readonly c: number;
  /** List items (HTML that gedcheck wrote and escaped) of who was there. */
  readonly e: readonly string[];
  /** The outline, when the place is a region. */
  readonly g?: Geometry;
}

/** `people/places.json`, from `site::map::build`. */
export interface PlacesJson {
  readonly places: readonly PlaceEntry[];
}

/** One holding in `people/land.json`, from `site::land::build`. */
export interface LandParcel {
  readonly id: string;
  readonly family: string;
  readonly who: string;
  readonly from: number;
  readonly to: number;
  readonly how: string;
  readonly label: LinkLabel;
  readonly legal: readonly string[];
  /** The source's title. */
  readonly source: string;
  /** The source's page on the site, when it has one. */
  readonly page: string | null;
  /** GeoJSON MultiPolygon coordinates. */
  readonly fill: readonly (readonly (readonly (readonly [number, number])[])[])[];
  /** GeoJSON MultiLineString coordinates. */
  readonly line: readonly (readonly (readonly [number, number])[])[];
}

/** A plat image laid over the map, in `people/land.json`, from `site::land::build`. */
export interface LandPlat {
  readonly url: string;
  readonly year: number;
  /** The last year it is shown for. */
  readonly to: number;
  readonly township: string;
  readonly title: string;
  readonly page: string | null;
  readonly credit: string;
  /** Top left, top right, bottom right, bottom left, as [lon, lat]. */
  readonly corners: readonly [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ];
}

/** A heritage site near family land, from `land::Site`. */
export interface LandSite {
  readonly id: string;
  readonly lat: number;
  readonly lon: number;
  readonly name: string;
  readonly what: string;
  readonly url: string;
}

/** The land panel's words, from `land::Words`. */
export interface LandWords {
  readonly heading: string;
  readonly intro: string;
  readonly kind: string;
  readonly show: string;
  readonly plats: string;
  readonly none: string;
  readonly one: string;
  readonly many: string;
  readonly shown_one: string;
  readonly shown_many: string;
}

/** `people/land.json`, from `site::land::build`. */
export interface LandJson {
  readonly parcels: readonly LandParcel[];
  readonly plats: readonly LandPlat[];
  readonly sites: readonly LandSite[];
  readonly words: LandWords;
}

/**
 * One entry in `search.json`, from `site::search::index`: a person ("p"), a place ("l") or a
 * page ("g"). A living person has `"s":"living"` and a link only when they have a page.
 */
export interface SearchEntry {
  readonly k: "p" | "l" | "g";
  readonly n: string;
  /** Years, the places around, or a page's summary. */
  readonly s?: string;
  /** The link, from the site root. */
  readonly u?: string;
}
