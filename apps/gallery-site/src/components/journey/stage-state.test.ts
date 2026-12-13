import { describe, expect, it } from "vitest";
import { featurePose, hangPose, roomPose, sideOf, stagePose, viewAt } from "./stage-state";
import { paintings } from "@/data/paintings";
import { framedSize } from "@/components/three/PaintingMesh";

const desk = viewAt(1440, 900);
const phone = viewAt(390, 844);

function box(p: { x: number; y: number; s: number }, ratio: number) {
  const f = framedSize(ratio);
  return { l: p.x - (f.w * p.s) / 2, r: p.x + (f.w * p.s) / 2, b: p.y - (f.h * p.s) / 2, t: p.y + (f.h * p.s) / 2 };
}

describe("the first wall", () => {
  for (const [name, view] of [["desktop", desk], ["phone", phone]] as const) {
    it(`hangs all six inside the ${name} view without overlapping`, () => {
      const boxes = paintings.map((p, i) => box(hangPose(p.file, p.ratio, i, view), p.ratio));
      for (const b of boxes) {
        expect(b.l).toBeGreaterThan(-view.w / 2);
        expect(b.r).toBeLessThan(view.w / 2);
        expect(b.b).toBeGreaterThan(-view.h / 2);
        expect(b.t).toBeLessThan(view.h / 2);
      }
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const c = boxes[j];
          const gap = 0.015 * view.h; // a visible strip of wall between any two frames
          const apart = a.r + gap < c.l || c.r + gap < a.l || a.t + gap < c.b || c.t + gap < a.b;
          expect(apart, `${paintings[i].file} overlaps ${paintings[j].file}`).toBe(true);
        }
    });
  }
  it("keeps the hang clear of the headline column on desktop", () => {
    for (const [i, p] of paintings.entries()) {
      expect(box(hangPose(p.file, p.ratio, i, desk), p.ratio).l).toBeGreaterThan(-0.11 * desk.w);
    }
  });
});

describe("a room", () => {
  it("hangs the canvas on alternating sides on desktop and centred on a phone", () => {
    expect(desk.compact).toBe(false);
    expect(phone.compact).toBe(true);
    expect(viewAt(1000, 1300).compact).toBe(false); // a tall desktop window keeps the two-column rooms
    expect(sideOf(0)).toBe(1);
    expect(featurePose(0, 1.4, desk).x).toBeGreaterThan(0);
    expect(featurePose(1, 1.4, desk).x).toBeLessThan(0);
    expect(featurePose(1, 1.4, phone).x).toBe(0);
  });
  it("fits every canvas in its half of the view and leaves the other half for the label", () => {
    for (const [i, p] of paintings.entries()) {
      const b = box(featurePose(i, p.ratio, desk), p.ratio);
      if (sideOf(i) === 1) expect(b.l).toBeGreaterThan(-0.02 * desk.w);
      else expect(b.r).toBeLessThan(0.02 * desk.w);
      const m = box(featurePose(i, p.ratio, phone), p.ratio);
      expect(m.b).toBeGreaterThan(-0.08 * phone.h); // the label owns the lower part of the screen
      expect(m.t).toBeLessThan(0.42 * phone.h); // clear of the nav
    }
  });
  it("is flat when pinned and off screen when the room is a full view away", () => {
    const p = paintings[2];
    const pinned = roomPose(2, p.ratio, desk, 0);
    const flat = featurePose(2, p.ratio, desk);
    for (const key of ["x", "y", "z", "rx", "ry", "rz", "s"] as const) expect(pinned[key]).toBeCloseTo(flat[key], 9);
    const below = box(roomPose(2, p.ratio, desk, 1.2), p.ratio);
    expect(below.t).toBeLessThan(-desk.h / 2);
    const above = box(roomPose(2, p.ratio, desk, -1.2), p.ratio);
    expect(above.b).toBeGreaterThan(desk.h / 2);
  });
});

describe("the journey", () => {
  const base = { view: desk, intro: 1 };
  it("moves the first canvas from the hang to its room while the white wall leaves", () => {
    const p = paintings[0];
    const at = (heroV: number) => stagePose({ ...base, index: 0, file: p.file, ratio: p.ratio, heroV, e: 1 - heroV });
    expect(at(0)).toMatchObject({ x: hangPose(p.file, p.ratio, 0, desk).x, z: 0 });
    const end = at(1);
    const f = featurePose(0, p.ratio, desk);
    expect(end.x).toBeCloseTo(f.x, 6);
    expect(end.s).toBeCloseTo(f.s, 6);
    expect(at(0.5).z).toBeGreaterThan(0.5); // lifts off the wall on the way
  });
  it("carries the other five away with the white wall", () => {
    const p = paintings[3];
    const gone = stagePose({ ...base, index: 3, file: p.file, ratio: p.ratio, heroV: 0.999, e: 4 });
    expect(box(gone, p.ratio).b).toBeGreaterThan(desk.h / 2 - 0.01);
  });
  it("drops each canvas in from above on load", () => {
    const p = paintings[1];
    const start = stagePose({ index: 1, file: p.file, ratio: p.ratio, view: desk, heroV: 0, e: 3, intro: 0 });
    expect(box(start, p.ratio).b).toBeGreaterThan(desk.h / 2);
  });
});
