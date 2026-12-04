import { describe, expect, it } from "vitest";
import { isShake } from "./useShake";

describe("isShake", () => {
  it("ignores a phone at rest (gravity only)", () => {
    expect(isShake(0, 0, 9.81, true)).toBe(false);
    expect(isShake(0.2, -0.1, 0.3, false)).toBe(false);
  });
  it("detects a hard shake with or without gravity in the reading", () => {
    expect(isShake(25, 4, 9.81, true)).toBe(true);
    expect(isShake(15, 3, 1, false)).toBe(true);
  });
});
