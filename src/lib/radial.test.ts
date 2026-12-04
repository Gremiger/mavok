import { describe, expect, it } from "vitest";
import { radialIndex, radialPosition } from "./radial";

describe("radial", () => {
  it("places the first item at the top and goes clockwise", () => {
    const top = radialPosition(0, 4, 100);
    expect(top.x).toBeCloseTo(0);
    expect(top.y).toBeCloseTo(-100);
    const right = radialPosition(1, 4, 100);
    expect(right.x).toBeCloseTo(100);
    expect(right.y).toBeCloseTo(0);
  });

  it("maps a direction to the item it points at, with a dead zone in the middle", () => {
    expect(radialIndex(0, -80, 4, 30)).toBe(0); // up
    expect(radialIndex(80, 0, 4, 30)).toBe(1); // right
    expect(radialIndex(0, 80, 4, 30)).toBe(2); // down
    expect(radialIndex(-80, 0, 4, 30)).toBe(3); // left
    expect(radialIndex(-30, -80, 4, 30)).toBe(0); // up, a little left: still the top item
    expect(radialIndex(5, 5, 4, 30)).toBeNull();
  });

  it("round-trips every item of a 5-wheel", () => {
    for (let i = 0; i < 5; i++) {
      const p = radialPosition(i, 5, 120);
      expect(radialIndex(p.x, p.y, 5, 30)).toBe(i);
    }
  });
});
