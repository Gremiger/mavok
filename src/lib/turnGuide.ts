import type { TurnItem } from "@/hooks/useCombatRound";

/** What the turn guide needs to know about this turn (all of it already tracked elsewhere). */
export interface TurnState {
  canReckless: boolean;
  recklessActive: boolean;
  attacks: number;
  /** Attacks spent on Grapple/Shove: no attack roll, so Reckless can still be declared after them. */
  forcedSaves: number;
  attacksPerAction: number;
  lightHit: boolean;
  hasOffhand: boolean;
  used: TurnItem[];
  rageActive: boolean;
  rageUsesLeft: number;
  rageExtended: boolean;
  largeFormReady: boolean;
  /** Names of features usable as a Bonus Action (Warrior of the Gods…). */
  bonusFeatures: string[];
  speed: number;
}

export type StepId = "rage" | "reckless" | "action" | "bonus" | "move" | "end";

export type StepAction =
  | "reckless-on"
  | "go-attacks"
  | "grapple"
  | "other-action"
  | "rage"
  | "go-offhand"
  | "large-form"
  | "warrior-dice"
  | "bonus-other"
  | "move"
  | "end-turn"
  | "skip";

export interface TurnStep {
  id: StepId;
  title: string;
  detail?: string;
  done: boolean;
  actions: { label: string; action: StepAction }[];
}

/**
 * A turn in order (XPHB): Rage before attacking, decide Reckless on the first attack, the Attack action,
 * the Bonus Action, movement, then end the turn. Steps can be skipped; the first
 * one not done is the suggested next step.
 */
export function turnSteps(s: TurnState, skipped: StepId[]): TurnStep[] {
  const steps: TurnStep[] = [];
  const skip = (id: StepId) => skipped.includes(id);

  // Rage goes first: entered after the attacks, they'd miss its damage.
  if (!s.rageActive && s.rageUsesLeft > 0 && !s.used.includes("bonus")) {
    steps.push({
      id: "rage",
      title: "¿Entrás en Rage?",
      detail: "Bonus Action · gasta 1 uso · conviene antes de atacar",
      done: s.attacks > 0 || skip("rage"),
      actions: [
        { label: "Entrar en Rage", action: "rage" },
        { label: "No", action: "skip" },
      ],
    });
  }

  if (s.canReckless) {
    steps.push({
      id: "reckless",
      title: "Reckless Attack",
      detail: s.recklessActive
        ? "Activo · Ventaja en ataques con FUE · te atacan con Ventaja"
        : "Se decide en tu primera tirada de ataque",
      done: s.recklessActive || s.attacks > s.forcedSaves || skip("reckless"),
      actions: [
        { label: "Atacar temerario", action: "reckless-on" },
        { label: "No", action: "skip" },
      ],
    });
  }

  const left = s.attacksPerAction - s.attacks;
  steps.push({
    id: "action",
    title: `Acción · Atacar ${s.attacks}/${s.attacksPerAction}`,
    detail: s.attacks > 0 && left > 0 ? `Te ${left === 1 ? "queda 1 ataque" : `quedan ${left} ataques`}` : undefined,
    // "action" is also marked by the first attack, so on its own it only closes the step before attacking.
    done: left <= 0 || (s.attacks === 0 && s.used.includes("action")) || skip("action"),
    actions: [
      { label: s.attacks > 0 ? "Seguir atacando" : "Atacar", action: "go-attacks" },
      { label: "Agarrar o empujar", action: "grapple" },
      s.attacks === 0
        ? { label: "Otra acción", action: "other-action" }
        : { label: "No ataco más", action: "skip" },
    ],
  });

  const bonus: TurnStep["actions"] = [];
  if (!s.rageActive && s.rageUsesLeft > 0) bonus.push({ label: "Entrar en Rage", action: "rage" });
  if (s.lightHit && s.hasOffhand) bonus.push({ label: "Atacar con la otra mano", action: "go-offhand" });
  if (s.largeFormReady) bonus.push({ label: "Large Form", action: "large-form" });
  for (const name of s.bonusFeatures) 
    bonus.push({ label: name, action: name === "Warrior of the Gods" ? "warrior-dice" : "bonus-other" });
  if (s.rageActive && !s.rageExtended) bonus.push({ label: "Extender la Rage", action: "bonus-other" });
  bonus.push({ label: "No la uso", action: "skip" });
  steps.push({
    id: "bonus",
    title: "Bonus Action",
    detail: s.rageActive && !s.rageExtended ? "Usarla extiende la Rage" : undefined,
    done: s.used.includes("bonus") || skip("bonus"),
    actions: bonus,
  });

  steps.push({
    id: "move",
    title: `Movimiento · ${s.speed} ft`,
    done: s.used.includes("move") || skip("move"),
    actions: [
      { label: "Me moví", action: "move" },
      { label: "No me muevo", action: "skip" },
    ],
  });

  steps.push({
    id: "end",
    title: "Terminar turno",
    detail: s.rageActive && !s.rageExtended ? "⚠️ La Rage no está extendida: termina al final de este turno" : undefined,
    done: false,
    actions: [{ label: "Siguiente ronda", action: "end-turn" }],
  });

  return steps;
}
