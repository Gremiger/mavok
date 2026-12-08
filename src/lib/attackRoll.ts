import type { AbilityScore, Attack, AppSettings } from "./types";
import type { DiceRoll } from "./dice";
import { rollD20WithRuleEdge, rollDiceMode } from "./rollWithMode";
import type { D20Edge } from "./rollEdge";
import { exhaustionPenalty } from "./exhaustion";
import { abilityModifier } from "./utils";

type StrDex = Pick<Record<AbilityScore, number>, "str" | "dex">;

/**
 * The ability an attack uses (XPHB): Finesse takes the better of STR and DEX (STR on a tie);
 * melee and Thrown weapons use STR; other ranged weapons (bows, crossbows…) use DEX.
 * recalculate.ts builds the attack bonus from this same choice.
 */
export function attackAbility(attack: Attack, scores: StrDex): "str" | "dex" {
  if (attack.properties.includes("Finesse"))
    return abilityModifier(scores.str) >= abilityModifier(scores.dex) ? "str" : "dex";
  const melee = !attack.range.includes("/") || attack.range === "5 ft";
  return melee || attack.properties.includes("Thrown") ? "str" : "dex";
}

/** Rage damage, Reckless Attack and Frenzy only work with attacks that use Strength. */
export function isStrBasedAttack(attack: Attack, scores: StrDex): boolean {
  return attackAbility(attack, scores) === "str";
}

export function toggleVersatileDamage(attack: Attack): Attack {
  if (!attack.versatileDamage) return attack;
  const match = attack.damage.match(/^(.+?)([+-]\d+)?$/);
  const currentBase = match ? match[1].trim() : attack.damage;
  const mod = match?.[2] ?? "";
  return {
    ...attack,
    damage: `${attack.versatileDamage}${mod}`,
    versatileDamage: currentBase,
  };
}

export function computeRageBonus(
  attack: Attack,
  rageActive: boolean,
  rageDamage: number,
  scores: StrDex
): number {
  return rageActive && isStrBasedAttack(attack, scores) ? rageDamage : 0;
}

export async function rollAttackHit(
  attack: Attack,
  /** edge: from ruleEdge() (Reckless Attack, Poisoned…). */
  opts: { edge: D20Edge; exhaustionLevel: number },
  mode: AppSettings["diceRollMode"]
): Promise<DiceRoll> {
  const bonus = attack.attackBonus + exhaustionPenalty(opts.exhaustionLevel);
  const { roll } = await rollD20WithRuleEdge(bonus, opts.edge, mode);
  return roll;
}

export async function rollAttackDamage(
  attack: Attack,
  opts: { rageActive: boolean; rageDamage: number; scores: StrDex },
  mode: AppSettings["diceRollMode"]
): Promise<DiceRoll> {
  const rageBonus = computeRageBonus(attack, opts.rageActive, opts.rageDamage, opts.scores);
  const dmgExpr = attack.damage.replace(/\s/g, "");
  let expr = dmgExpr;
  if (rageBonus > 0) {
    const match = expr.match(/^(.+?)([+-]\d+)$/);
    if (match) {
      const newMod = parseInt(match[2]) + rageBonus;
      expr = `${match[1]}${newMod >= 0 ? "+" : ""}${newMod}`;
    } else {
      expr = `${expr}+${rageBonus}`;
    }
  }
  const { roll } = await rollDiceMode(expr, mode);
  return roll;
}
