import { isD20Crit, isD20Fumble, type DiceRoll } from "./dice";

/** Running tally of d20 tests (attacks, checks, saves, initiative, manual 1d20). */
export interface RollStats {
  d20: number;
  /** Sum of the kept d20 face (the higher one with advantage), for the average. */
  sum: number;
  nat20: number;
  nat1: number;
  /** When the tally started (ms), so "since" can be shown after a reset. */
  since: number;
}

const KEY = "mavok_roll_stats";
const EVENT = "mavok-roll-stats";

function empty(): RollStats {
  return { d20: 0, sum: 0, nat20: 0, nat1: 0, since: Date.now() };
}

export function parseRollStats(raw: string | null): RollStats | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    return typeof s?.d20 === "number" ? (s as RollStats) : null;
  } catch {
    return null;
  }
}

/** Pure: the stats after one more roll; non-d20 rolls (damage, 2d6…) leave them as they were. */
export function addRoll(stats: RollStats, roll: DiceRoll): RollStats {
  if (!roll.expression.startsWith("1d20") || roll.rolls.length === 0) return stats;
  return {
    ...stats,
    d20: stats.d20 + 1,
    sum: stats.sum + Math.max(...roll.rolls),
    nat20: stats.nat20 + (isD20Crit(roll) ? 1 : 0),
    nat1: stats.nat1 + (isD20Fumble(roll) ? 1 : 0),
  };
}

function write(stats: RollStats): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // storage full: stats are a curiosity, never block a roll
  }
}

export function recordRoll(roll: DiceRoll): void {
  if (typeof window === "undefined") return;
  const next = addRoll(parseRollStats(localStorage.getItem(KEY)) ?? empty(), roll);
  write(next);
}

export function resetRollStats(): void {
  write(empty());
}

/** Undo for a reset: puts back a snapshot taken with getRollStatsSnapshot(). */
export function restoreRollStats(raw: string | null): void {
  const stats = parseRollStats(raw);
  if (stats) write(stats);
}

// For useSyncExternalStore: the raw string is a stable snapshot between writes.
export function subscribeRollStats(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function getRollStatsSnapshot(): string | null {
  return localStorage.getItem(KEY);
}
