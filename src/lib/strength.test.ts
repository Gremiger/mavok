import { describe, it, expect } from "vitest";
import { MAVOK_DEFAULT } from "@/data/mavok-default";
import type { Character } from "./types";
import { carryLimits, currentSpeed, jumpDistances, unarmedSaveDC } from "./strength";

const mavok = structuredClone(MAVOK_DEFAULT) as Character;
const large: Character = {
  ...mavok,
  resources: { ...mavok.resources, largeForm: { total: 1, remaining: 0, active: true } },
};

describe("strength limits (STR 17, level 1)", () => {
  it("Grapple/Shove DC is 8 + STR + proficiency", () => {
    expect(unarmedSaveDC(mavok)).toBe(13);
  });

  it("jumps full with a run-up, half rounded down from standing, never below 0", () => {
    expect(jumpDistances(17)).toEqual({
      long: { running: 17, standing: 8 },
      high: { running: 6, standing: 3 },
    });
    expect(jumpDistances(1).high.running).toBe(0);
  });

  it("carries as Large, and as Huge in Large Form", () => {
    expect(carryLimits(mavok)).toEqual({ carry: 510, push: 1020 });
    expect(carryLimits(large)).toEqual({ carry: 1020, push: 2040 });
  });

  it("Speed counts Large Form and Exhaustion, never below 0", () => {
    expect(currentSpeed(large)).toBe(45);
    expect(currentSpeed({ ...mavok, combat: { ...mavok.combat, exhaustionLevel: 2 } })).toBe(25);
    expect(currentSpeed({ ...mavok, combat: { ...mavok.combat, speed: 10, exhaustionLevel: 5 } })).toBe(0);
  });
});
