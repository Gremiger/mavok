import { describe, expect, it } from "vitest";
import { withRemainder } from "./DramaticCheck";

describe("withRemainder", () => {
  it("drops zero parts and adds whatever is unexplained as Otros", () => {
    expect(withRemainder(6, [{ label: "FUE", value: 3 }, { label: "Competencia", value: 2 }, { label: "Exhaustion", value: 0 }])).toEqual([
      { label: "FUE", value: 3 },
      { label: "Competencia", value: 2 },
      { label: "Otros", value: 1 },
    ]);
  });
  it("adds nothing when the parts already sum up", () => {
    expect(withRemainder(1, [{ label: "FUE", value: 3 }, { label: "Exhaustion", value: -2 }])).toHaveLength(2);
  });
});
