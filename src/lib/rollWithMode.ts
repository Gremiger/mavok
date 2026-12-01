import {
  parseExpression,
  composeRoll,
  composeEdgeRoll,
  rollDice,
  rollD20WithAdvantage,
  rollD20WithDisadvantage,
  type DiceRoll,
} from "./dice";
import { roll3D, scheduleHide } from "./diceBox";
import { recordRoll } from "./rollStats";
import { combineEdges, consumeNextEdge, type D20Edge } from "./rollEdge";
import type { AppSettings } from "./types";

export interface RollWithModeResult {
  roll: DiceRoll;
  usedFallback: boolean;
}

// Every roll in the app goes through these functions, so stats are recorded
// and the player's one-shot Advantage/Disadvantage (rollEdge.ts) applied here.
function tracked(result: RollWithModeResult): RollWithModeResult {
  recordRoll(result.roll);
  return result;
}

const PLAIN_D20 = /^1d20([+-]\d+)?$/;

export async function rollDiceMode(
  expression: string,
  mode: AppSettings["diceRollMode"]
): Promise<RollWithModeResult> {
  // A manual "1d20+N" is a d20 test too, so a pending edge applies to it.
  if (PLAIN_D20.test(expression.replace(/\s/g, ""))) {
    const edge = consumeNextEdge();
    if (edge) return tracked(await rollD20EdgeUntracked(parseExpression(expression).modifier, edge, mode));
  }
  return tracked(await rollDiceModeUntracked(expression, mode));
}

async function rollDiceModeUntracked(
  expression: string,
  mode: AppSettings["diceRollMode"]
): Promise<RollWithModeResult> {
  if (mode === "3d") {
    try {
      const { count, faces, modifier } = parseExpression(expression);
      const faceValues = await roll3D(count, faces);
      const roll = composeRoll(expression, faceValues, modifier);
      scheduleHide(1500);
      return { roll, usedFallback: false };
    } catch {
      // Falls through to the text path below — 3D unavailable
      // (assets missing, WebGL unsupported, offline with nothing
      // cached) never blocks the ability to roll.
    }
  }
  return { roll: rollDice(expression), usedFallback: mode === "3d" };
}

/** A d20 test with no rule-given edge; the player's pending edge, if any, applies. */
export async function rollD20Mode(
  modifier: number,
  mode: AppSettings["diceRollMode"]
): Promise<RollWithModeResult> {
  return rollD20WithEdgeMode(modifier, null, mode);
}

/** A d20 test with rule-given Advantage (Reckless Attack, Danger Sense…). */
export async function rollD20WithAdvantageMode(
  modifier: number,
  mode: AppSettings["diceRollMode"]
): Promise<RollWithModeResult> {
  return rollD20WithEdgeMode(modifier, "adv", mode);
}

async function rollD20WithEdgeMode(
  modifier: number,
  ruleEdge: D20Edge,
  mode: AppSettings["diceRollMode"]
): Promise<RollWithModeResult> {
  const edge = combineEdges(ruleEdge, consumeNextEdge());
  if (!edge) {
    return tracked(await rollDiceModeUntracked(`1d20${modifier >= 0 ? "+" : ""}${modifier}`, mode));
  }
  return tracked(await rollD20EdgeUntracked(modifier, edge, mode));
}

async function rollD20EdgeUntracked(
  modifier: number,
  edge: "adv" | "dis",
  mode: AppSettings["diceRollMode"]
): Promise<RollWithModeResult> {
  if (mode === "3d") {
    try {
      const faceValues = await roll3D(2, 20);
      scheduleHide(1500);
      return { roll: composeEdgeRoll(edge, faceValues, modifier), usedFallback: false };
    } catch {
      // Falls through to the text path below.
    }
  }
  const roll = edge === "adv" ? rollD20WithAdvantage(modifier) : rollD20WithDisadvantage(modifier);
  return { roll, usedFallback: mode === "3d" };
}
