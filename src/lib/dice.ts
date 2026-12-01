export interface DiceRoll {
  expression: string;
  rolls: number[];
  modifier: number;
  total: number;
  timestamp: number;
}

export function parseExpression(
  expression: string
): { count: number; faces: number; modifier: number } {
  const match = expression.match(/^(\d+)d(\d+)([+-]\d+)?$/);
  if (!match) throw new Error(`Invalid dice expression: ${expression}`);
  return {
    count: parseInt(match[1]),
    faces: parseInt(match[2]),
    modifier: match[3] ? parseInt(match[3]) : 0,
  };
}

export function generateFaces(count: number, faces: number): number[] {
  return Array.from({ length: count }, () =>
    Math.floor(Math.random() * faces) + 1
  );
}

export function composeRoll(
  expression: string,
  rolls: number[],
  modifier: number
): DiceRoll {
  return {
    expression,
    rolls,
    modifier,
    total: rolls.reduce((a, b) => a + b, 0) + modifier,
    timestamp: Date.now(),
  };
}

export function rollDice(expression: string): DiceRoll {
  const { count, faces, modifier } = parseExpression(expression);
  return composeRoll(expression, generateFaces(count, faces), modifier);
}

export function rollD20(modifier: number = 0): DiceRoll {
  return rollDice(`1d20${modifier >= 0 ? "+" : ""}${modifier}`);
}

export function rollD20WithAdvantage(modifier: number = 0): DiceRoll {
  const [d1, d2] = generateFaces(2, 20);
  return composeEdgeRoll("adv", [d1, d2], modifier);
}

export function rollD20WithDisadvantage(modifier: number = 0): DiceRoll {
  const [d1, d2] = generateFaces(2, 20);
  return composeEdgeRoll("dis", [d1, d2], modifier);
}

/** Advantage keeps the higher d20, Disadvantage the lower (XPHB "Advantage"/"Disadvantage"). */
export function composeEdgeRoll(edge: "adv" | "dis", faces: number[], modifier: number): DiceRoll {
  const kept = edge === "adv" ? Math.max(...faces) : Math.min(...faces);
  return {
    expression: `1d20${edge}${modifier >= 0 ? "+" : ""}${modifier}`,
    rolls: faces,
    modifier,
    total: kept + modifier,
    timestamp: Date.now(),
  };
}

function isD20Roll(roll: DiceRoll): boolean {
  return roll.expression.startsWith("1d20") && roll.rolls.length > 0;
}

/** "1d20adv+3" → "1d20 con ventaja +3", for history rows. */
export function formatRollExpression(expression: string): string {
  return expression.replace(/^1d20(adv|dis)/, (_, e) => `1d20 con ${e === "adv" ? "ventaja" : "desventaja"} `);
}

/** The d20 face that counts: the higher one with advantage, the lower with disadvantage. */
export function keptD20(roll: DiceRoll): number | null {
  if (!isD20Roll(roll)) return null;
  if (roll.expression.startsWith("1d20adv")) return Math.max(...roll.rolls);
  if (roll.expression.startsWith("1d20dis")) return Math.min(...roll.rolls);
  return roll.rolls[0];
}

export function isD20Crit(roll: DiceRoll): boolean {
  return keptD20(roll) === 20;
}

export function isD20Fumble(roll: DiceRoll): boolean {
  return keptD20(roll) === 1;
}

export async function rollDiceAsync(expression: string): Promise<DiceRoll> {
  return rollDice(expression);
}

export async function rollD20Async(modifier: number = 0): Promise<DiceRoll> {
  return rollD20(modifier);
}

export async function rollD20WithAdvantageAsync(
  modifier: number = 0
): Promise<DiceRoll> {
  return rollD20WithAdvantage(modifier);
}
