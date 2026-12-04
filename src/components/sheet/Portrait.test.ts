import { describe, expect, it } from "vitest";
import { portraitState } from "./Portrait";

describe("portraitState", () => {
  it("prefers 0 HP, then Rage, then Bloodied", () => {
    expect(portraitState(0, 30, true)).toBe("down");
    expect(portraitState(10, 30, true)).toBe("raging");
    expect(portraitState(15, 30, false)).toBe("bloodied");
    expect(portraitState(16, 30, false)).toBe("calm");
  });
});
