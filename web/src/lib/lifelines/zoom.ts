// How far the lifelines page can zoom: out until the whole drawing fits the view with a margin,
// whatever the width and time stretch, and in to a fixed limit.

export const MAX_ZOOM = 400;

export interface Size {
  w: number;
  h: number;
}

/**
 * The smallest zoom. `unit` is screen pixels per drawing unit at zoom 1; `ax` and `ay` stretch
 * width and time. Never above 1, so the page's own fit is always reachable.
 */
export function minZoom(view: Size, drawing: Size, unit: number, ax: number, ay: number): number {
  const fit = Math.min(view.w / (unit * drawing.w * ax), view.h / (unit * drawing.h * ay));
  return Math.min(1, fit * 0.9);
}

export interface View {
  x: number;
  y: number;
  k: number;
}

/**
 * The view that shows the whole drawing in the part of the screen `room` (x, y, w, h), centred,
 * with `margin` pixels clear on every side. No stretch: fitting resets it.
 */
export function fitAll(room: { x: number; y: number; w: number; h: number }, drawing: Size, unit: number, margin = 12): View {
  const w = Math.max(1, room.w - margin * 2);
  const h = Math.max(1, room.h - margin * 2);
  const k = Math.min(w / (unit * drawing.w), h / (unit * drawing.h));
  return {
    k,
    x: room.x + (room.w - k * unit * drawing.w) / 2,
    y: room.y + (room.h - k * unit * drawing.h) / 2,
  };
}

/** A part of the drawing, in drawing units: x0..x1 across, y0..y1 down. */
export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * The view that shows all of `box` in `room`, centred, with `pad` (a share of the room) clear on
 * each side, keeping the stretch `ax`, `ay`. A box smaller than `least` (drawing units) is framed
 * as if that size, so a one-year event on one person opens a readable stretch around it rather
 * than the deepest zoom; and the zoom never goes below `floor`.
 */
export function frameBox(room: { x: number; y: number; w: number; h: number }, box: Box, unit: number, ax: number, ay: number, least: Size, pad = 0.05, floor = 0): View {
  const bw = Math.max(box.x1 - box.x0, least.w);
  const bh = Math.max(box.y1 - box.y0, least.h);
  const k = Math.min(MAX_ZOOM, Math.max(floor, Math.min((room.w * (1 - 2 * pad)) / (unit * ax * bw), (room.h * (1 - 2 * pad)) / (unit * ay * bh))));
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  return { k, x: room.x + room.w / 2 - k * unit * ax * cx, y: room.y + room.h / 2 - k * unit * ay * cy };
}
