import { describe, expect, it } from "vitest";
import { activeIndex, cameraFor, spotFor, HALL_STEP } from "./hall-state";

const N = 6;

describe("hall camera", () => {
  it("starts far behind the first work and stands in front of it after the intro", () => {
    const start = cameraFor(0, N);
    const first = spotFor(0);
    expect(start.z).toBeGreaterThan(first.z + 7);
    const atFirst = cameraFor(1 / (N + 1), N);
    expect(atFirst.z).toBeCloseTo(first.z + 4.1, 1);
    expect(atFirst.lookZ).toBeCloseTo(first.z, 5);
  });
  it("dwells for the first third of a section, then walks to the next work", () => {
    const sectionStart = 2 / (N + 1); // start of work 1's section
    const dwell = cameraFor(sectionStart + 0.25 / (N + 1), N);
    expect(dwell.z).toBeCloseTo(spotFor(1).z + 4.1, 3);
    const end = cameraFor(3 / (N + 1) - 1e-9, N);
    expect(end.z).toBeCloseTo(spotFor(2).z + 4.1, 2);
  });
  it("steps back from the last work at the end", () => {
    const last = cameraFor(1, N);
    expect(last.z).toBeGreaterThan(spotFor(N - 1).z + 4.1);
    expect(last.x).toBeCloseTo(0, 5);
  });
  it("hangs works alternately right and left, one step apart", () => {
    expect(spotFor(0).x).toBeGreaterThan(0);
    expect(spotFor(1).x).toBeLessThan(0);
    expect(spotFor(3).z).toBe(-3 * HALL_STEP);
  });
  it("stands closer and looks above the work on a portrait screen", () => {
    const desk = cameraFor(1 / (N + 1), N, false);
    const phone = cameraFor(1 / (N + 1), N, true);
    expect(phone.z).toBeLessThan(desk.z);
    expect(phone.lookY).toBeGreaterThan(desk.lookY);
  });
  it("reports the nearest work for the rail", () => {
    expect(activeIndex(0, N)).toBe(-1);
    expect(activeIndex(1.1 / (N + 1), N)).toBe(0);
    expect(activeIndex(1, N)).toBe(N - 1);
  });
});
