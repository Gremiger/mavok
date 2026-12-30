import { rollDiceAsync } from "./dice";
import type { CombatState } from "./types";

export interface HitDiceSpendResult {
  combat: Pick<CombatState, "currentHp" | "hitDice">;
  healing: number;
  rollTotal: number;
}

export async function spendHitDie(
  combat: CombatState,
  conMod: number
): Promise<HitDiceSpendResult | null> {
  if (combat.hitDice.remaining <= 0) return null;
  const roll = await rollDiceAsync(`1d12${conMod >= 0 ? "+" : ""}${conMod}`);
  const healing = Math.max(1, roll.total);
  const newHp = Math.min(combat.currentHp + healing, combat.maxHp);
  return {
    combat: {
      currentHp: newHp,
      hitDice: { ...combat.hitDice, remaining: combat.hitDice.remaining - 1 },
    },
    healing,
    rollTotal: roll.total,
  };
}

/** Size of the Warrior of the Gods d12 pool (Zealot, XPHB): 4, +1 at levels 6, 12 and 17. */
export function warriorDiceTotal(level: number): number {
  return 4 + [6, 12, 17].filter((l) => level >= l).length;
}
