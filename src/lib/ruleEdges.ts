import type { AbilityScore, Attack, Character, Feature } from "./types";
import type { D20Edge } from "./rollEdge";
import { isStrBasedAttack } from "./attackRoll";

/** A d20 test the app rolls: an attack, or an ability check / saving throw with a given ability. */
export type D20Test =
  | { kind: "attack"; attack: Attack }
  | { kind: "check" | "save"; ability: AbilityScore }
  | { kind: "initiative" };

export interface RuleEdge {
  edge: D20Edge;
  /** Why: one label per source ("Rage", "Poisoned"…), for the UI. */
  adv: string[];
  dis: string[];
}

// Conditions that include Incapacitated (5etools conditions.ts, XPHB).
const INCAPACITATING = ["Incapacitated", "Paralyzed", "Petrified", "Stunned", "Unconscious"];

/**
 * Advantage/Disadvantage the rules give automatically (XPHB, 5etools text).
 * Only unconditional effects: situational ones (Frightened, Grappled, Invisible)
 * stay as hints in RollEdgeToggle, because they depend on what's happening at the table.
 */
export function ruleEdge(c: Character, test: D20Test): RuleEdge {
  const adv: string[] = [];
  const dis: string[] = [];
  const conds = c.combat.conditions;
  const has = (name: string) => conds.includes(name);
  const feature = (name: string) => c.features.some((f) => f.name === name && f.level <= c.meta.level);
  const rage = c.resources.rpiRages.active;

  if (test.kind === "attack") {
    if (c.combat.recklessActive && isStrBasedAttack(test.attack, c.attributes)) adv.push("Reckless Attack");
    for (const n of ["Blinded", "Poisoned", "Prone", "Restrained"]) if (has(n)) dis.push(n);
  } else if (test.kind === "initiative") {
    // Initiative is a DEX check, so Poisoned applies too.
    if (feature("Feral Instinct")) adv.push("Feral Instinct");
    if (has("Invisible")) adv.push("Invisible");
    if (conds.some((n) => INCAPACITATING.includes(n))) dis.push("Incapacitated");
    if (has("Poisoned")) dis.push("Poisoned");
  } else if (test.kind === "check") {
    if (rage && test.ability === "str") adv.push("Rage");
    if (c.resources.largeForm?.active && test.ability === "str") adv.push("Large Form");
    if (has("Poisoned")) dis.push("Poisoned");
  } else {
    if (rage && test.ability === "str") adv.push("Rage");
    if (test.ability === "dex" && feature("Danger Sense") && !conds.some((n) => INCAPACITATING.includes(n)))
      adv.push("Danger Sense");
    if (test.ability === "dex" && has("Restrained")) dis.push("Restrained");
  }

  // XPHB: any Advantage plus any Disadvantage cancel out.
  const edge: D20Edge = adv.length && dis.length ? null : adv.length ? "adv" : dis.length ? "dis" : null;
  return { edge, adv, dis };
}

// "You automatically fail Strength and Dexterity saving throws" (5etools conditions.ts, XPHB).
const AUTO_FAIL_STR_DEX = ["Paralyzed", "Petrified", "Stunned", "Unconscious"];

/** Why a saving throw fails without rolling, or null. 0 HP means Unconscious. */
export function autoFailSave(c: Character, ability: AbilityScore): string | null {
  if (ability !== "str" && ability !== "dex") return null;
  return (
    c.combat.conditions.find((n) => AUTO_FAIL_STR_DEX.includes(n)) ??
    (c.combat.currentHp === 0 ? "Unconscious (0 HP)" : null)
  );
}

/** Incapacitated, or a condition that includes it; 0 HP means Unconscious, which does. */
export function isIncapacitated(c: Character): boolean {
  return c.combat.currentHp === 0 || c.combat.conditions.some((n) => INCAPACITATING.includes(n));
}

/** XPHB Rage: it ends early if you have the Incapacitated condition. */
export function endRageIfIncapacitated(c: Character): Character {
  if (!c.resources.rpiRages.active || !isIncapacitated(c)) return c;
  // Relentless Rage (level 11) triggers on dropping to 0 HP *while raging*: leave the Rage for that save.
  const relentless = c.features.some((f) => f.name === "Relentless Rage" && f.level <= c.meta.level);
  if (relentless && !c.combat.conditions.some((n) => INCAPACITATING.includes(n))) return c;
  return { ...c, resources: { ...c.resources, rpiRages: { ...c.resources.rpiRages, active: false } } };
}

/** Short Spanish label for the UI, e.g. "Ventaja · Rage" or "Se anulan · Rage / Poisoned". */
export function ruleEdgeLabel({ adv, dis }: RuleEdge): string | null {
  if (adv.length && dis.length) return `Se anulan · ${adv.join(", ")} / ${dis.join(", ")}`;
  if (adv.length) return `Ventaja · ${adv.join(", ")}`;
  if (dis.length) return `Desventaja · ${dis.join(", ")}`;
  return null;
}

export interface DamageRider {
  name: string;
  dice: string;
  note: string;
}

/** Extra damage a hit can add right now (subclass features, XPHB). Once per turn: the player decides when. */
export function damageRiders(c: Character, attack: Attack, rageDamage: number): DamageRider[] {
  const riders: DamageRider[] = [];
  const has = (name: string) => c.features.some((f) => f.name === name && f.level <= c.meta.level);
  if (!c.resources.rpiRages.active) return riders;
  if (has("Frenzy") && c.combat.recklessActive && isStrBasedAttack(attack, c.attributes))
    riders.push({ name: "Frenzy", dice: `${rageDamage}d6`, note: `primer objetivo que impactás en tu turno · ${attack.damageType}` });
  if (has("Divine Fury"))
    riders.push({ name: "Divine Fury", dice: `1d6+${Math.floor(c.meta.level / 2)}`, note: "primera criatura que impactás en tu turno · Necrotic o Radiant" });
  return riders;
}

export type FeatureTiming = "action" | "bonus" | "reaction" | "onHit" | "passive";

// Features with their own controls in Combate, or no combat use: not listed again.
const COMBAT_HIDDEN = new Set([
  "Rage", "Reckless Attack", "Stone's Endurance", "Weapon Mastery", "Unarmored Defense", "Tough",
  "Ability Score Improvement", "Epic Boon", "Barbarian Subclass", "Subclass Feature",
  "Path of the Berserker", "Path of the Wild Heart", "Path of the World Tree", "Path of the Zealot",
  "Primal Knowledge", "Giant Ancestry: Stone Giant", "Animal Speaker", "Nature Speaker", "Large Form",
]);

// Where the description's wording alone would misplace them (5etools text, XPHB).
const TIMING: Record<string, FeatureTiming> = {
  Frenzy: "onHit",
  "Divine Fury": "onHit",
  "Brutal Strike": "onHit",
  "Improved Brutal Strike": "onHit",
  "Instinctive Pounce": "passive", // part of the Bonus Action that enters Rage
  "Rage of the Wilds": "passive",
  "Vitality of the Tree": "passive",
  "Relentless Rage": "passive",
  "Rage of the Gods": "passive", // taken when entering Rage; its Reaction is one option inside it
  "Persistent Rage": "passive",
  "Retaliation": "reaction",
  "Branches of the Tree": "reaction",
};

/** When a feature is used in combat, or null if Combate shouldn't list it. */
export function featureTiming(f: Feature): FeatureTiming | null {
  if (COMBAT_HIDDEN.has(f.name)) return null;
  if (TIMING[f.name]) return TIMING[f.name];
  if (/bonus action/i.test(f.description)) return "bonus";
  if (/\b(a|your) reaction\b|reacción/i.test(f.description)) return "reaction";
  if (/\b(magic|an?) action\b/i.test(f.description)) return "action";
  return "passive";
}
