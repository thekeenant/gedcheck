import assert from "node:assert/strict";
import { test } from "node:test";
import { fitAll, frameBox, MAX_ZOOM, minZoom } from "./zoom.ts";

const fits = (k: number, view: { w: number; h: number }, drawing: { w: number; h: number }, unit: number, ax: number, ay: number): boolean =>
  drawing.w * unit * ax * k <= view.w && drawing.h * unit * ay * k <= view.h;

test("zoomed all the way out, the whole chart fits the view", () => {
  const view = { w: 1280, h: 700 };
  const drawing = { w: 1000, h: 9000 };
  const unit = 1.28;
  for (const [ax, ay] of [[1, 1], [8, 1], [1, 8], [0.25, 2]] as const) {
    const k = minZoom(view, drawing, unit, ax, ay);
    assert.ok(fits(k, view, drawing, unit, ax, ay), `stretch ${ax}×${ay}`);
  }
});

test("a tall tree on a phone can zoom out below 0.6", () => {
  assert.ok(minZoom({ w: 390, h: 600 }, { w: 1000, h: 9000 }, 0.39, 1, 1) < 0.6);
});

test("a short, wide tree can still zoom out past its width fit", () => {
  // The page's drawing is as wide as the view at zoom 1.
  assert.ok(minZoom({ w: 1280, h: 700 }, { w: 100, h: 20 }, 12.8, 1, 1) < 1);
});

test("fitting all shows the whole drawing inside the room with its margin, centred", () => {
  const room = { x: 136, y: 26, w: 1144, h: 728 };
  for (const drawing of [{ w: 1000, h: 9000 }, { w: 1000, h: 300 }]) {
    const unit = 1280 / drawing.w;
    const v = fitAll(room, drawing, unit, 12);
    const left = v.x;
    const top = v.y;
    const right = v.x + v.k * unit * drawing.w;
    const bottom = v.y + v.k * unit * drawing.h;
    assert.ok(left >= room.x + 12 - 1e-9 && right <= room.x + room.w - 12 + 1e-9, "fits across");
    assert.ok(top >= room.y + 12 - 1e-9 && bottom <= room.y + room.h - 12 + 1e-9, "fits down");
    // One direction is filled to the margin.
    assert.ok(Math.abs(right - left - (room.w - 24)) < 1e-6 || Math.abs(bottom - top - (room.h - 24)) < 1e-6);
    // Centred.
    assert.ok(Math.abs(left - room.x - (room.x + room.w - right)) < 1e-6);
    assert.ok(Math.abs(top - room.y - (room.y + room.h - bottom)) < 1e-6);
    // And the floor lets the reader zoom out at least that far.
    assert.ok(minZoom(room, drawing, unit, 1, 1) <= v.k);
  }
});

test("going to an era frames its whole span, not a slice of it", () => {
  const room = { x: 136, y: 26, w: 1144, h: 674 };
  const unit = 1.28;
  // A famine across 600 columns' worth of width and 3 years.
  const box = { x0: 100, x1: 700, y0: 4000, y1: 4012 };
  const v = frameBox(room, box, unit, 1, 1, { w: 60, h: 120 }, 0.05);
  const left = v.x + v.k * unit * box.x0;
  const right = v.x + v.k * unit * box.x1;
  const top = v.y + v.k * unit * box.y0;
  const bottom = v.y + v.k * unit * box.y1;
  assert.ok(left >= room.x && right <= room.x + room.w, `width ${left}..${right}`);
  assert.ok(top >= room.y && bottom <= room.y + room.h, `height ${top}..${bottom}`);
  // It fills the room one way or the other, with a little padding.
  assert.ok(right - left > room.w * 0.85 || bottom - top > room.h * 0.85);
  // Centred.
  assert.ok(Math.abs((left + right) / 2 - (room.x + room.w / 2)) < 1);
});

test("a single-year event on one person does not zoom all the way in", () => {
  const room = { x: 0, y: 0, w: 1000, h: 700 };
  const v = frameBox(room, { x0: 500, x1: 500, y0: 3000, y1: 3000 }, 1, 1, 1, { w: 60, h: 120 }, 0.05);
  assert.ok(v.k < MAX_ZOOM / 10, `k ${v.k}`);
  // The minimum box (60 by 120 units) fits.
  assert.ok(v.k * 60 <= room.w && v.k * 120 <= room.h);
  assert.ok(Math.abs(v.x + v.k * 500 - 500) < 1 && Math.abs(v.y + v.k * 3000 - 350) < 1);
});

test("stretch is kept when framing an era", () => {
  const room = { x: 0, y: 0, w: 1000, h: 700 };
  const box = { x0: 0, x1: 400, y0: 0, y1: 100 };
  const v = frameBox(room, box, 1, 2, 3, { w: 1, h: 1 }, 0);
  assert.ok(v.k * 2 * 400 <= 1000 + 1e-9 && v.k * 3 * 100 <= 700 + 1e-9);
});

test("framing never zooms out past the floor", () => {
  const v = frameBox({ x: 0, y: 0, w: 100, h: 100 }, { x0: 0, x1: 1e6, y0: 0, y1: 1 }, 1, 1, 1, { w: 1, h: 1 }, 0, 0.5);
  assert.equal(v.k, 0.5);
});
