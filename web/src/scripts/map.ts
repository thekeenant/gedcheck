// The map on the Places page: MapLibre GL with open tiles and no key, flat (no tilt, no turn),
// starting on the globe since the families are spread across the world. Countries, states and
// counties are shaded areas; towns and farms are dots sized by how much happened there, and
// gather into larger dots when zoomed out. Data comes from people/places.json, which
// gedcheck writes from the privacy-filtered tree; the list below the map holds the same places.
import {
  isClusterSource,
  type Expression,
  type GeoJsonFeature,
  type LngLat,
  type LngLatBounds,
  type MapInstance,
  type MapLibre,
  type Marker,
  type Popup,
} from "../types/maplibre.ts";
import type { Coordinates, LandJson, LandParcel, LandPlat, LandSite, LandWords, PlaceEntry, PlacesJson } from "../types/site-json.ts";

/** Something a popup can open on: a place, a holding or a heritage site. */
interface Pickable {
  readonly id: string;
  readonly lon: number;
  readonly lat: number;
}

/** A holding with the middle of its outline, for its dot and its popup. */
interface Holding extends LandParcel, Pickable {}

type Child = Node | string;

const ACCENT = "#8a5a2b";
const NONE = "";
const FAMILY_COLOURS = ["#b5452b", "#2b6cb5", "#3c8a3a", "#8a3a8a", "#b58a1e", "#1e8a8a"] as const;
const familyColour = (i: number): string => FAMILY_COLOURS[i % FAMILY_COLOURS.length] ?? ACCENT;

function el(tag: string, attrs: Readonly<Record<string, string>> | null, ...children: Child[]): HTMLElement {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) if (v) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

const str = (v: unknown): string => (typeof v === "string" ? v : String(v));

const STYLE = {
  version: 8,
  projection: { type: "globe" },
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
    topo: {
      type: "raster",
      tiles: ["https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png"],
      tileSize: 256,
      minzoom: 6,
      maxzoom: 18,
      bounds: [4.0, 57.8, 31.5, 71.3],
      attribution: '© <a href="https://www.kartverket.no/">Kartverket</a> (CC BY 4.0)',
    },
  },
  layers: [
    { id: "osm", type: "raster", source: "osm" },
    { id: "topo", type: "raster", source: "topo", minzoom: 6 },
  ],
};

function start(mount: HTMLElement, gl: MapLibre): void {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let map: MapInstance;
  try {
    map = new gl.Map({
      container: mount,
      style: STYLE,
      center: [-35, 50],
      zoom: 1.6,
      maxPitch: 0,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      cooperativeGestures: true,
    });
  } catch {
    mount.replaceWith(el("p", { class: "hatnote" }, "The map needs WebGL, which this browser does not offer. The places are listed below."));
    return;
  }
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  // Bottom left, so the zoom buttons never sit over a popup's close button.
  map.addControl(new gl.NavigationControl({ showCompass: false }), "bottom-left");

  const byId = new Map<string, PlaceEntry>();

  // Find an address or place: the reader's words go from their browser to OpenStreetMap's
  // Nominatim and nowhere else; the site keeps nothing. A pin marks what was found.
  let found: Marker | null = null;
  const finder = el("form", { class: "map-find", role: "search" });
  const query = el("input", { type: "search", placeholder: "Find an address or place", "aria-label": "Find an address or place", autocomplete: "off" });
  const status = el("span", { class: "map-find-status", "aria-live": "polite" });
  finder.append(query, el("button", { type: "submit" }, "Find"), status);
  mount.before(finder);
  finder.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = query instanceof HTMLInputElement ? query.value.trim() : "";
    if (!q) return;
    status.textContent = "Looking...";
    fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(q))
      .then((r) => r.json() as Promise<readonly { readonly lon: string; readonly lat: string }[]>)
      .then((hits) => {
        const hit = hits[0];
        if (!hit) {
          status.textContent = "Not found.";
          return;
        }
        status.textContent = "";
        const at: LngLat = [Number(hit.lon), Number(hit.lat)];
        if (found) found.remove();
        found = new gl.Marker({ color: "#1d4f91" }).setLngLat(at).addTo(map);
        const view = { center: at, zoom: 15 };
        if (reduce) map.jumpTo(view);
        else map.flyTo({ ...view, duration: 2000, essential: false });
      })
      .catch(() => {
        status.textContent = "The search could not be reached.";
      });
  });

  function popupFor(place: PlaceEntry): HTMLElement {
    const box = el("div", { class: "map-popup" });
    box.append(el("span", { class: "map-kind" }, place.g ? "Area" : "Place"));
    box.append(el("b", {}, place.n));
    if (place.w) box.append(el("div", { class: "map-within" }, place.w));
    if (place.e.length) {
      const list = el("ul", null);
      // Entries are list items gedcheck wrote and escaped: a linked name and what happened there.
      list.innerHTML = place.e.join("");
      box.append(list);
    }
    const inside = place.c - place.e.length;
    const more = el("a", { href: "#" + place.id, class: "map-more" }, inside > 0 ? `${inside} more inside, in the list` : "In the list");
    more.addEventListener("click", () => {
      const d = document.getElementById(place.id);
      for (let p: Element | null = d; p; p = p.parentElement?.closest("details") ?? null) {
        if (p instanceof HTMLDetailsElement) p.open = true;
      }
    });
    box.append(more);
    return box;
  }

  let popup: Popup | null = null;
  // The picked place stands out: an area outlined and filled darker, a dot ringed.
  function highlight(id: string | null): void {
    if (!map.getLayer("region-picked-fill")) return;
    for (const layer of ["region-picked-fill", "region-picked-line", "point-picked", "parcel-picked"]) {
      if (map.getLayer(layer)) map.setFilter(layer, ["==", ["get", "id"], id || NONE]);
    }
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && popup) popup.remove();
  });
  function open(place: Pickable, at: LngLat | { lng: number; lat: number } | null, content: Node): void {
    if (popup) popup.remove();
    const mine = new gl.Popup({ maxWidth: "22em", closeOnClick: false, closeButton: true })
      .setLngLat(at ?? [place.lon, place.lat])
      .setDOMContent(content)
      .addTo(map);
    mine.on("close", () => {
      if (popup === mine) {
        popup = null;
        highlight(null);
      }
    });
    popup = mine;
    highlight(place.id);
  }
  const openPlace = (place: PlaceEntry, at: LngLat | { lng: number; lat: number } | null = null): void =>
    open(place, at, popupFor(place));

  function go(place: PlaceEntry): void {
    if (place.g) {
      // A region: zoom to fit its outline.
      const b = new gl.LngLatBounds();
      const walk = (c: Coordinates): void => {
        if (typeof c[0] === "number") b.extend(c as readonly number[]);
        else for (const inner of c as readonly Coordinates[]) walk(inner);
      };
      walk(place.g.coordinates);
      map.fitBounds(b, { padding: 30, maxZoom: 9, animate: !reduce, duration: 1500 });
    } else if (reduce) map.jumpTo({ center: [place.lon, place.lat], zoom: 11 });
    else map.flyTo({ center: [place.lon, place.lat], zoom: 11, duration: 2000, essential: false });
    openPlace(place);
  }

  // Family land: each holding outlined in its family's colour for the years the records show
  // it, and the old county plats laid over the ground they map. A slider picks the year.
  const parcels = new Map<string, Holding>();
  const sites = new Map<string, LandSite>();

  // The land panel's words, set when the land loads.
  let words: LandWords | null = null;
  function parcelPopup(p: Holding): HTMLElement {
    const box = el("div", { class: "map-popup" });
    box.append(el("span", { class: "map-kind" }, words?.kind ?? ""));
    box.append(el("b", {}, p.who));
    box.append(el("div", { class: "map-within" }, p.legal.join("; ")));
    const years = p.from === p.to ? String(p.from) : `${p.from} to ${p.to}`;
    box.append(el("p", {}, `${p.how}. Records: ${years}. `, el("span", { class: "label label-" + p.label }, p.label)));
    const src = p.page ? el("a", { href: p.page }, p.source) : el("span", {}, p.source);
    box.append(el("p", { class: "map-source" }, "Source: ", src));
    return box;
  }

  function sitePopup(p: LandSite): HTMLElement {
    const box = el("div", { class: "map-popup" });
    box.append(el("span", { class: "map-kind" }, "Heritage site"));
    box.append(el("b", {}, p.name));
    box.append(el("p", {}, p.what));
    box.append(el("p", { class: "map-source" }, "Source: ", el("a", { href: p.url }, "Kulturminnesøk"), ", Riksantikvaren"));
    return box;
  }

  const pointer = (layer: string): void => {
    map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
  };

  // Heritage sites on or near family land: always shown, a small diamond-like square.
  function addSites(list: readonly LandSite[]): void {
    if (!list.length) return;
    for (const p of list) sites.set(p.id, p);
    map.addSource("sites", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: list.map(
          (p): GeoJsonFeature => ({ type: "Feature", geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties: { id: "site-" + p.id, site: p.id } }),
        ),
      },
    });
    map.addLayer(
      {
        id: "site-dot",
        type: "circle",
        source: "sites",
        minzoom: 9,
        paint: { "circle-color": "#2f5d3a", "circle-radius": 5, "circle-stroke-color": "#fff", "circle-stroke-width": 1.5 },
      },
      "clusters",
    );
    pointer("site-dot");
  }

  function addLand(land: LandJson): void {
    const said = land.words;
    words = said;
    addSites(land.sites);
    if (!land.parcels.length && !land.plats.length) return;
    const families = [...new Set(land.parcels.map((p) => p.family))];
    const colour: unknown[] = ["match", ["get", "family"]];
    families.forEach((f, i) => colour.push(f, familyColour(i)));
    colour.push(ACCENT);
    const fills: GeoJsonFeature[] = [];
    const lines: GeoJsonFeature[] = [];
    const dots: GeoJsonFeature[] = [];
    const holdings: Holding[] = land.parcels.map((p) => {
      // The middle of the holding, for its dot when zoomed out and for its popup.
      const pts = p.line.flat();
      const lon = pts.reduce((a, c) => a + c[0], 0) / pts.length;
      const lat = pts.reduce((a, c) => a + c[1], 0) / pts.length;
      return { ...p, lon, lat };
    });
    for (const p of holdings) {
      parcels.set(p.id, p);
      const props = { id: p.id, family: p.family, from: p.from, to: p.to };
      fills.push({ type: "Feature", geometry: { type: "MultiPolygon", coordinates: p.fill }, properties: props });
      lines.push({ type: "Feature", geometry: { type: "MultiLineString", coordinates: p.line }, properties: props });
      dots.push({ type: "Feature", geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties: props });
    }
    // A plat's image loads the first time its year is picked; it lies under every other layer
    // drawn from the family's data.
    function platLayer(i: number, plat: LandPlat): string {
      const id = "plat-" + i;
      if (!map.getLayer(id)) {
        map.addSource(id, { type: "image", url: plat.url, coordinates: plat.corners });
        map.addLayer({ id, type: "raster", source: id, paint: { "raster-opacity": 0.85, "raster-fade-duration": 0 } }, "region-fill");
      }
      return id;
    }
    map.addSource("parcels", { type: "geojson", data: { type: "FeatureCollection", features: fills } });
    map.addSource("parcel-edges", { type: "geojson", data: { type: "FeatureCollection", features: lines } });
    map.addLayer({ id: "parcel-fill", type: "fill", source: "parcels", paint: { "fill-color": colour, "fill-opacity": 0.35 } }, "clusters");
    map.addLayer({ id: "parcel-line", type: "line", source: "parcel-edges", paint: { "line-color": colour, "line-width": 2.5 } }, "clusters");
    map.addSource("parcel-dots", { type: "geojson", data: { type: "FeatureCollection", features: dots } });
    // Zoomed out a holding is too small to see; a dot in its family's colour stands in.
    map.addLayer(
      {
        id: "parcel-dot",
        type: "circle",
        source: "parcel-dots",
        maxzoom: 11,
        paint: { "circle-color": colour, "circle-radius": 6, "circle-stroke-color": "#fff", "circle-stroke-width": 1.5 },
      },
      "clusters",
    );
    map.addLayer(
      {
        id: "parcel-picked",
        type: "line",
        source: "parcel-edges",
        filter: ["==", ["get", "id"], NONE],
        paint: { "line-color": "#000", "line-width": 4 },
      },
      "clusters",
    );
    for (const layer of ["parcel-fill", "parcel-dot"]) pointer(layer);

    // The years the slider stops at: every year a record or a plat shows.
    const years = [...new Set([...land.parcels.flatMap((p) => [p.from, p.to]), ...land.plats.flatMap((p) => [p.year, p.to])])].sort((a, b) => a - b);
    const count = (y: number): number => land.parcels.filter((p) => p.from <= y && y <= p.to).length;
    const first = years[0] ?? 0;
    const startYear = years.reduce((best, y) => (count(y) > count(best) ? y : best), first);

    const panel = el("div", { class: "land-panel" });
    const head = el("p", { class: "land-head" }, el("b", {}, said.heading + " "));
    const show = el("button", { type: "button", class: "land-go" }, said.show);
    head.append(show);
    const slider = el("input", { type: "range", min: "0", max: String(years.length - 1), step: "1", id: "land-year", "aria-label": "Year" });
    if (slider instanceof HTMLInputElement) slider.value = String(years.indexOf(startYear));
    const out = el("output", { for: "land-year", class: "land-year" });
    const platBox = el("input", { type: "checkbox", id: "land-plats" });
    if (platBox instanceof HTMLInputElement) platBox.checked = true;
    const platsOn = (): boolean => platBox instanceof HTMLInputElement && platBox.checked;
    const platLabel = el("label", { for: "land-plats" }, " " + said.plats);
    const note = el("p", { class: "land-note" });
    const held = el("ul", { class: "land-held" });
    const key = el("ul", { class: "land-key" });
    families.forEach((f, i) => {
      const sw = el("span", { class: "land-swatch" });
      sw.style.background = familyColour(i);
      key.append(el("li", {}, sw, f));
    });
    panel.append(head, el("div", { class: "land-row" }, slider, out), el("div", { class: "land-row" }, platBox, platLabel), key, held, note);
    mount.after(panel);

    // fitBounds leaves maxZoom to the camera it flies to, which ignores it, so a small place
    // filled the screen. The zoom is capped here: 17 shows a town block with its streets.
    function fitLand(b: LngLatBounds, padding: number): void {
      const cam = map.cameraForBounds(b, { padding });
      if (!cam) return;
      map.flyTo({ ...cam, zoom: Math.min(cam.zoom, 17), animate: !reduce, duration: 1500 });
    }
    const inYearOf = (y: number): Holding[] => holdings.filter((p) => p.from <= y && y <= p.to);
    function fly(p: Holding): void {
      mount.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      const b = new gl.LngLatBounds();
      for (const seg of p.line) for (const c of seg) b.extend(c);
      fitLand(b, 60);
      open(p, [p.lon, p.lat], parcelPopup(p));
    }
    let current = startYear;
    function setYear(y: number): void {
      current = y;
      out.textContent = String(y);
      // Each holding of the year by name and place; a tap flies to it.
      held.replaceChildren(
        ...inYearOf(y).map((p) => {
          const sw = el("span", { class: "land-swatch" });
          sw.style.background = familyColour(families.indexOf(p.family));
          const b = el("button", { type: "button", class: "land-item" }, sw, `${p.who}: ${p.legal.join("; ")}`);
          b.addEventListener("click", () => fly(p));
          return el("li", {}, b);
        }),
      );
      const inYear: Expression = ["all", ["<=", ["get", "from"], y], [">=", ["get", "to"], y]];
      for (const id of ["parcel-fill", "parcel-line", "parcel-dot"]) map.setFilter(id, inYear);
      // A plat stands from its year to its last year.
      const shows = (p: LandPlat): boolean => p.year <= y && y <= p.to;
      const plats = land.plats.filter(shows);
      land.plats.forEach((p, i) => {
        const on = shows(p) && platsOn();
        if (on) map.setLayoutProperty(platLayer(i, p), "visibility", "visible");
        else if (map.getLayer("plat-" + i)) map.setLayoutProperty("plat-" + i, "visibility", "none");
      });
      const n = count(y);
      note.replaceChildren(`${y}: ${n === 0 ? said.none : n === 1 ? said.one : `${n} ${said.many}`}.`);
      if (plats.length && platsOn()) {
        // Each plat named and credited, linked to its source page.
        const list = el("ul", { class: "land-plats" });
        for (const p of plats) {
          const name = p.page ? el("a", { href: p.page }, p.title) : el("span", {}, p.title);
          list.append(el("li", {}, name, p.credit ? `. ${p.credit}` : ""));
        }
        note.append(el("span", {}, " " + (plats.length > 1 ? said.shown_many : said.shown_one)), list);
      }
    }
    const picked = (): number => years[slider instanceof HTMLInputElement ? Number(slider.value) : 0] ?? startYear;
    slider.addEventListener("input", () => setYear(picked()));
    platBox.addEventListener("change", () => setYear(picked()));
    // The year's holdings, or every holding when the year has none.
    show.addEventListener("click", () => {
      const list = inYearOf(current);
      const only = list.length === 1 ? list[0] : undefined;
      if (only) {
        fly(only);
        return;
      }
      const b = new gl.LngLatBounds();
      for (const p of list.length ? list : holdings) for (const seg of p.line) for (const c of seg) b.extend(c);
      mount.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      fitLand(b, 40);
    });
    setYear(startYear);
  }

  map.on("load", () => {
    fetch("places.json")
      .then((r) => r.json() as Promise<PlacesJson>)
      .then((data) => {
        const regions: GeoJsonFeature[] = [];
        const points: GeoJsonFeature[] = [];
        for (const p of data.places) {
          byId.set(p.id, p);
          const props = { id: p.id, c: p.c };
          if (p.g) regions.push({ type: "Feature", geometry: p.g, properties: props });
          else points.push({ type: "Feature", geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties: props });
        }
        map.addSource("regions", { type: "geojson", data: { type: "FeatureCollection", features: regions } });
        map.addSource("points", {
          type: "geojson",
          data: { type: "FeatureCollection", features: points },
          cluster: true,
          clusterRadius: 40,
          clusterMaxZoom: 10,
          clusterProperties: { total: ["+", ["get", "c"]] },
        });
        map.addLayer({ id: "region-fill", type: "fill", source: "regions", paint: { "fill-color": ACCENT, "fill-opacity": 0.09 } });
        map.addLayer({ id: "region-line", type: "line", source: "regions", paint: { "line-color": ACCENT, "line-opacity": 0.45, "line-width": 1 } });
        map.addLayer({
          id: "clusters",
          type: "circle",
          source: "points",
          filter: ["has", "point_count"],
          paint: {
            "circle-color": ACCENT,
            "circle-opacity": 0.85,
            "circle-stroke-color": "#fff",
            "circle-stroke-width": 1.5,
            "circle-radius": ["interpolate", ["linear"], ["get", "total"], 1, 10, 50, 16, 500, 26],
          },
        });
        map.addLayer({
          id: "point",
          type: "circle",
          source: "points",
          filter: ["!", ["has", "point_count"]],
          paint: {
            "circle-color": ACCENT,
            "circle-stroke-color": "#fff",
            "circle-stroke-width": 1.5,
            "circle-radius": ["interpolate", ["linear"], ["get", "c"], 1, 5, 10, 8, 100, 13],
          },
        });

        map.addLayer(
          {
            id: "region-picked-fill",
            type: "fill",
            source: "regions",
            filter: ["==", ["get", "id"], NONE],
            paint: { "fill-color": ACCENT, "fill-opacity": 0.28 },
          },
          "clusters",
        );
        map.addLayer(
          {
            id: "region-picked-line",
            type: "line",
            source: "regions",
            filter: ["==", ["get", "id"], NONE],
            paint: { "line-color": "#5a3510", "line-width": 3 },
          },
          "clusters",
        );
        map.addLayer({
          id: "point-picked",
          type: "circle",
          source: "points",
          filter: ["==", ["get", "id"], NONE],
          paint: {
            "circle-color": "rgba(0,0,0,0)",
            "circle-stroke-color": "#5a3510",
            "circle-stroke-width": 3,
            "circle-radius": ["+", 5, ["interpolate", ["linear"], ["get", "c"], 1, 5, 10, 8, 100, 13]],
          },
        });
        map.on("click", "clusters", (e) => {
          const f = e.features[0];
          const source = map.getSource("points");
          if (!f || !isClusterSource(source)) return;
          const center = f.geometry.coordinates as LngLat;
          void source.getClusterExpansionZoom(Number(f.properties["cluster_id"])).then((zoom) => {
            map.easeTo({ center, zoom, duration: reduce ? 0 : 600 });
          });
        });
        map.on("click", (e) => {
          // With a popup open, a tap on the map closes it rather than opening another, so a
          // tap anywhere (most of the globe is a shaded country) gets the reader out.
          if (popup && popup.isOpen()) {
            popup.remove();
            return;
          }
          // A dot wins over the family land around it, and the land over the area.
          const hit = map.queryRenderedFeatures(e.point, { layers: ["point", "clusters"] })[0];
          if (hit) {
            const place = hit.layer.id === "point" ? byId.get(str(hit.properties["id"])) : undefined;
            if (place) openPlace(place);
            return;
          }
          if (map.getLayer("site-dot")) {
            const mark = map.queryRenderedFeatures(e.point, { layers: ["site-dot"] })[0];
            const site = mark ? sites.get(str(mark.properties["site"])) : undefined;
            if (site) {
              open({ id: "site-" + site.id, lon: site.lon, lat: site.lat }, null, sitePopup(site));
              return;
            }
          }
          if (map.getLayer("parcel-fill")) {
            const lot = map.queryRenderedFeatures(e.point, { layers: ["parcel-dot", "parcel-fill"] })[0];
            const parcel = lot ? parcels.get(str(lot.properties["id"])) : undefined;
            if (parcel) {
              open(parcel, e.lngLat, parcelPopup(parcel));
              return;
            }
          }
          // The smallest area under the tap: the county before the state before the country.
          const areas = map.queryRenderedFeatures(e.point, { layers: ["region-fill"] });
          const smallest = areas
            .map((f) => byId.get(str(f.properties["id"])))
            .filter((p): p is PlaceEntry => p !== undefined)
            .sort((a, b) => a.c - b.c || b.id.length - a.id.length)[0];
          if (smallest) openPlace(smallest, e.lngLat);
        });
        for (const layer of ["point", "clusters", "region-fill"]) pointer(layer);

        // "map" buttons in the list below fly to that place.
        for (const b of document.querySelectorAll<HTMLButtonElement>("button.maplink")) {
          b.addEventListener("click", (ev) => {
            ev.preventDefault();
            const place = byId.get(b.dataset["place"] ?? "");
            if (!place) return;
            mount.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
            go(place);
          });
        }

        fetch("land.json")
          .then((r) => (r.ok ? (r.json() as Promise<LandJson>) : null))
          .then((land) => {
            if (land) addLand(land);
          })
          .catch(() => {
            // No land file, or a broken one: the map shows the places without family land.
          });
      })
      .catch(() => {
        mount.after(el("p", { class: "hatnote" }, "The places could not be loaded onto the map; they are listed below."));
      });
  });
}

const mount = document.getElementById("map");
const gl = window.maplibregl;
if (mount && gl) start(mount, gl);
