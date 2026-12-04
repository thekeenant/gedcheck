import assert from "node:assert/strict";
import { test } from "node:test";
import { fitAll, minZoom } from "./zoom.ts";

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
