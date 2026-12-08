import { describe, it, expect } from "vitest";
import { applyDamage } from "./damage";

describe("applyDamage", () => {
  it("reduces first, then halves rounding down (XPHB order of application)", () => {
    // 28 − 5 = 23 → halved 11
    expect(applyDamage({ amount: 28, reduction: 5, resistant: true, hp: 30, temp: 0 })).toEqual({ taken: 11, hp: 19, temp: 0 });
  });

  it("temp HP absorbs before HP, and HP never goes below 0", () => {
    expect(applyDamage({ amount: 10, reduction: 0, resistant: false, hp: 20, temp: 4 })).toEqual({ taken: 10, hp: 14, temp: 0 });
    expect(applyDamage({ amount: 50, reduction: 0, resistant: false, hp: 20, temp: 0 }).hp).toBe(0);
  });

  it("a reduction bigger than the damage leaves 0", () => {
    expect(applyDamage({ amount: 6, reduction: 9, resistant: true, hp: 20, temp: 2 })).toEqual({ taken: 0, hp: 20, temp: 2 });
  });
});
