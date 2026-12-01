import { describe, it, expect, beforeEach } from "vitest";
import { combineEdges, getNextEdge, setNextEdge } from "./rollEdge";
import { rollD20Mode, rollD20WithAdvantageMode, rollDiceMode } from "./rollWithMode";
import { isD20Crit, isD20Fumble, keptD20, composeEdgeRoll } from "./dice";

describe("combineEdges (XPHB: one of each at most, and they cancel)", () => {
  it("keeps a single edge and cancels opposite ones", () => {
    expect(combineEdges(null, null)).toBe(null);
    expect(combineEdges("adv", null)).toBe("adv");
    expect(combineEdges(null, "dis")).toBe("dis");
    expect(combineEdges("adv", "adv")).toBe("adv");
    expect(combineEdges("adv", "dis")).toBe(null);
  });
});

describe("disadvantage rolls", () => {
  it("keep the lower face; crit needs both 20s, any 1 is a fumble", () => {
    const r = composeEdgeRoll("dis", [17, 4], 3);
    expect(r.expression).toBe("1d20dis+3");
    expect(r.total).toBe(7);
    expect(keptD20(r)).toBe(4);
    expect(isD20Crit(composeEdgeRoll("dis", [20, 12], 0))).toBe(false);
    expect(isD20Crit(composeEdgeRoll("dis", [20, 20], 0))).toBe(true);
    expect(isD20Fumble(composeEdgeRoll("dis", [1, 18], 0))).toBe(true);
    expect(isD20Fumble(composeEdgeRoll("adv", [1, 18], 0))).toBe(false);
  });
});

describe("pending edge in rollWithMode", () => {
  beforeEach(() => {
    localStorage.clear();
    setNextEdge(null);
  });

  it("applies to the next d20 test only", async () => {
    setNextEdge("dis");
    const first = await rollD20Mode(2, "text");
    expect(first.roll.expression).toBe("1d20dis+2");
    expect(getNextEdge()).toBe(null);
    const second = await rollD20Mode(2, "text");
    expect(second.roll.expression).toBe("1d20+2");
  });

  it("cancels against rule-given advantage (e.g. Reckless Attack)", async () => {
    setNextEdge("dis");
    const { roll } = await rollD20WithAdvantageMode(5, "text");
    expect(roll.expression).toBe("1d20+5");
    expect(roll.rolls).toHaveLength(1);
  });

  it("applies to a manual 1d20 but not to damage dice", async () => {
    setNextEdge("adv");
    const damage = await rollDiceMode("2d6+3", "text");
    expect(damage.roll.expression).toBe("2d6+3");
    expect(getNextEdge()).toBe("adv");
    const manual = await rollDiceMode("1d20+1", "text");
    expect(manual.roll.expression).toBe("1d20adv+1");
    expect(getNextEdge()).toBe(null);
  });
});
