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
