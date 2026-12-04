// What the browser scripts put on window, for one another and for inline page code, and the
// vendored MapLibre global.
import type { MapLibre } from "./maplibre.ts";
import type { SearchEntry } from "./site-json.ts";

declare global {
  interface Window {
    /** Set by names.js. */
    nameKey?: (text: string) => string;
    /** Set by suggest.js: the site search, for the results page. */
    siteSearch?: (query: string) => Promise<SearchEntry[]>;
    /** Set by suggest.js: the path from the page to the site root. */
    siteSearchRoot?: string;
    /** Set by assets/vendor/maplibre-gl.js on the Places page. */
    maplibregl?: MapLibre;
  }
}
