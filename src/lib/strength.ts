import type { Character } from "./types";
import { abilityModifier } from "./utils";

/** Speed right now: Large Form gives +10 ft, each Exhaustion level takes 5 ft (XPHB). */
export function currentSpeed({ combat, resources }: Character): number {
  return Math.max(0, combat.speed + (resources.largeForm.active ? 10 : 0) - 5 * combat.exhaustionLevel);
}

/** Save DC of the Grapple and Shove options of an Unarmed Strike, and of escaping the Grapple (XPHB). */
export function unarmedSaveDC({ attributes, meta }: Character): number {
  return 8 + abilityModifier(attributes.str) + meta.proficiencyBonus;
}

/** Jump distances in feet (XPHB): full after moving 10 ft, half (rounded down) from standing. */
export function jumpDistances(str: number) {
  const high = Math.max(0, 3 + abilityModifier(str));
  return {
    long: { running: str, standing: Math.floor(str / 2) },
    high: { running: high, standing: Math.floor(high / 2) },
  };
}

/**
 * Pounds Mavok can carry, and drag/lift/push (XPHB Carrying Capacity). Medium is STR × 15 / × 30;
 * each size up doubles it: always one from Powerful Build, another while in Large Form.
 */
export function carryLimits(
  { attributes, resources }: Character,
  largeForm = resources.largeForm.active
) {
  const carry = attributes.str * 15 * 2 * (largeForm ? 2 : 1);
  return { carry, push: carry * 2 };
}
