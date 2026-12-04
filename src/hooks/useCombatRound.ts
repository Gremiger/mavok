"use client";

import { useCallback, useState } from "react";

const ROUND_KEY = "mavok_combat_round";
const USED_KEY = "mavok_turn_used";
const RAGE_KEY = "mavok_rage_start_round";

export const TURN_ITEMS = ["action", "bonus", "reaction", "move"] as const;
export type TurnItem = (typeof TURN_ITEMS)[number];

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // storage full: the counter still works for this session
  }
}

function loadUsed(): TurnItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(USED_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((x): x is TurnItem => TURN_ITEMS.includes(x)) : [];
  } catch {
    return [];
  }
}

/**
 * Current combat round (0 = not in combat) and what this turn has already
 * spent (action, bonus action, reaction, movement). Kept in LocalStorage,
 * outside the Character, so it survives tab switches and reloads mid-fight
 * without a migration. Changing the round starts a fresh turn.
 * Only used by components mounted after the character loads (client-only).
 */
export function useCombatRound() {
  const [round, setRoundState] = useState(() => {
    const n = Number(localStorage.getItem(ROUND_KEY));
    return Number.isInteger(n) && n > 0 ? n : 0;
  });
  const [used, setUsed] = useState<TurnItem[]>(loadUsed);
  // Round the current Rage began in (0 = unknown: not raging, or raged outside combat).
  const [rageStart, setRageStartState] = useState(() => Number(localStorage.getItem(RAGE_KEY)) || 0);

  const setRound = useCallback((next: number) => {
    const value = Math.max(0, Math.floor(next));
    setRoundState(value);
    setUsed([]);
    store(ROUND_KEY, value > 0 ? String(value) : null);
    store(USED_KEY, null);
    if (value === 0) {
      setRageStartState(0);
      store(RAGE_KEY, null);
    }
  }, []);

  const setRageStart = useCallback((r: number) => {
    setRageStartState(r);
    store(RAGE_KEY, r > 0 ? String(r) : null);
  }, []);

  const toggleUsed = useCallback((item: TurnItem) => {
    setUsed((prev) => {
      const next = prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item];
      store(USED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { round, setRound, used, toggleUsed, rageStart, setRageStart };
}
