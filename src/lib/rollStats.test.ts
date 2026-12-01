import { describe, it, expect, beforeEach } from "vitest";
import { addRoll, recordRoll, resetRollStats, parseRollStats, getRollStatsSnapshot, type RollStats } from "./rollStats";
import type { DiceRoll } from "./dice";

const base: RollStats = { d20: 0, sum: 0, nat20: 0, nat1: 0, since: 0 };
const roll = (expression: string, rolls: number[]): DiceRoll => ({
  expression,
  rolls,
  modifier: 0,
  total: 0,
  timestamp: 0,
});

describe("addRoll", () => {
  it("counts a d20 test, its face, nat 20 and nat 1", () => {
    let s = addRoll(base, roll("1d20+5", [20]));
    s = addRoll(s, roll("1d20-1", [1]));
    s = addRoll(s, roll("1d20+0", [12]));
    expect(s).toMatchObject({ d20: 3, sum: 33, nat20: 1, nat1: 1 });
  });

  it("keeps the higher face with advantage; a nat 1 needs both dice on 1", () => {
    let s = addRoll(base, roll("1d20adv+3", [4, 17]));
    s = addRoll(s, roll("1d20adv+3", [1, 9]));
    expect(s).toMatchObject({ d20: 2, sum: 26, nat20: 0, nat1: 0 });
  });

  it("ignores damage and other non-d20 rolls", () => {
    expect(addRoll(base, roll("2d6+3", [6, 6]))).toBe(base);
    expect(addRoll(base, roll("1d12+2", [12]))).toBe(base);
  });
});

describe("recordRoll / resetRollStats", () => {
  beforeEach(() => localStorage.clear());

  it("persists across calls and resets to zero", () => {
    recordRoll(roll("1d20+2", [20]));
    recordRoll(roll("1d20+2", [8]));
    expect(parseRollStats(getRollStatsSnapshot())).toMatchObject({ d20: 2, sum: 28, nat20: 1 });
    resetRollStats();
    expect(parseRollStats(getRollStatsSnapshot())).toMatchObject({ d20: 0, sum: 0, nat20: 0, nat1: 0 });
  });

  it("treats corrupt stored data as empty", () => {
    localStorage.setItem("mavok_roll_stats", "{not json");
    recordRoll(roll("1d20", [5]));
    expect(parseRollStats(getRollStatsSnapshot())).toMatchObject({ d20: 1, sum: 5 });
  });
});
