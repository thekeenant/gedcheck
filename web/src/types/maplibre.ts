// The part of MapLibre GL JS that the Places map uses. The library itself is the vendored
// script at assets/vendor/maplibre-gl.js, which sets window.maplibregl; it is not an npm
// dependency, so its surface is declared here, only as far as map.ts calls it.

export type LngLat = readonly [lon: number, lat: number];

/** A style expression or filter: a JSON array MapLibre evaluates. */
export type Expression = readonly unknown[];

export interface LayerSpec {
  readonly id: string;
  readonly type: "fill" | "line" | "circle" | "raster";
  readonly source: string;
  readonly filter?: Expression;
  readonly minzoom?: number;
  readonly maxzoom?: number;
  readonly paint?: Readonly<Record<string, unknown>>;
}

export interface GeoJsonFeature {
  readonly type: "Feature";
  readonly geometry: { readonly type: string; readonly coordinates: unknown };
  readonly properties: Readonly<Record<string, string | number>>;
}

export interface FeatureCollection {
  readonly type: "FeatureCollection";
  readonly features: readonly GeoJsonFeature[];
}

export type SourceSpec =
  | {
      readonly type: "geojson";
      readonly data: FeatureCollection;
      readonly cluster?: boolean;
      readonly clusterRadius?: number;
      readonly clusterMaxZoom?: number;
      readonly clusterProperties?: Readonly<Record<string, Expression>>;
    }
  | { readonly type: "image"; readonly url: string; readonly coordinates: readonly LngLat[] };

/** A feature found under the pointer. Its properties are what the source gave, unchecked. */
export interface RenderedFeature {
  readonly layer: { readonly id: string };
  readonly properties: Readonly<Record<string, unknown>>;
  readonly geometry: { readonly type: string; readonly coordinates?: unknown };
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface MapMouseEvent {
  readonly point: Point;
  readonly lngLat: { readonly lng: number; readonly lat: number };
}

export interface MapLayerMouseEvent extends MapMouseEvent {
  readonly features: readonly RenderedFeature[];
}

export interface Camera {
  readonly center?: LngLat | { readonly lng: number; readonly lat: number };
  readonly zoom: number;
}

export interface FlyOptions {
  readonly center?: LngLat | { readonly lng: number; readonly lat: number };
  readonly zoom?: number;
  readonly duration?: number;
  readonly essential?: boolean;
  readonly animate?: boolean;
}

export interface LngLatBounds {
  extend(point: LngLat | readonly number[]): LngLatBounds;
}

export interface ClusterSource {
  getClusterExpansionZoom(clusterId: number): Promise<number>;
}

export interface MapOptions {
  readonly container: HTMLElement;
  readonly style: unknown;
  readonly center: LngLat;
  readonly zoom: number;
  readonly maxPitch: number;
  readonly dragRotate: boolean;
  readonly pitchWithRotate: boolean;
  readonly touchPitch: boolean;
  readonly cooperativeGestures: boolean;
}

export interface MapInstance {
  readonly touchZoomRotate: { disableRotation(): void };
  readonly keyboard: { disableRotation(): void };
  addControl(control: unknown, position: string): void;
  on(event: "load", handler: () => void): void;
  on(event: "click", handler: (e: MapMouseEvent) => void): void;
  on(event: "click" | "mouseenter" | "mouseleave", layer: string, handler: (e: MapLayerMouseEvent) => void): void;
  addSource(id: string, source: SourceSpec): void;
  addLayer(layer: LayerSpec, before?: string): void;
  getLayer(id: string): unknown;
  getSource(id: string): unknown;
  setFilter(layer: string, filter: Expression): void;
  setLayoutProperty(layer: string, name: string, value: string): void;
  queryRenderedFeatures(point: Point, options: { readonly layers: readonly string[] }): RenderedFeature[];
  getCanvas(): HTMLCanvasElement;
  jumpTo(camera: FlyOptions): void;
  flyTo(options: FlyOptions): void;
  easeTo(options: FlyOptions): void;
  fitBounds(bounds: LngLatBounds, options: { readonly padding: number; readonly maxZoom: number; readonly animate: boolean; readonly duration: number }): void;
  cameraForBounds(bounds: LngLatBounds, options: { readonly padding: number }): Camera | undefined;
}

export interface Marker {
  setLngLat(at: LngLat): Marker;
  addTo(map: MapInstance): Marker;
  remove(): void;
}

export interface Popup {
  setLngLat(at: LngLat | { readonly lng: number; readonly lat: number }): Popup;
  setDOMContent(node: Node): Popup;
  addTo(map: MapInstance): Popup;
  on(event: "close", handler: () => void): Popup;
  remove(): void;
  isOpen(): boolean;
}

export interface MapLibre {
  readonly Map: new (options: MapOptions) => MapInstance;
  readonly NavigationControl: new (options: { readonly showCompass: boolean }) => unknown;
  readonly Marker: new (options: { readonly color: string }) => Marker;
  readonly Popup: new (options: { readonly maxWidth: string; readonly closeOnClick: boolean; readonly closeButton: boolean }) => Popup;
  readonly LngLatBounds: new () => LngLatBounds;
}

/** A source added with cluster: true answers getClusterExpansionZoom. */
export function isClusterSource(source: unknown): source is ClusterSource {
  return typeof source === "object" && source !== null && "getClusterExpansionZoom" in source;
}
