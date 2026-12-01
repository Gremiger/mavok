"use client";

import { useCallback, useState } from "react";

const KEY = "mavok_combat_round";

/**
 * Current combat round (0 = not in combat). Kept in LocalStorage, outside the
 * Character, so it survives tab switches and reloads mid-fight without a migration.
 * Only used by components mounted after the character loads (client-only).
 */
export function useCombatRound(): [number, (round: number) => void] {
  const [round, setRoundState] = useState(() => {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n > 0 ? n : 0;
  });

  const setRound = useCallback((next: number) => {
    const value = Math.max(0, Math.floor(next));
    setRoundState(value);
    try {
      if (value > 0) localStorage.setItem(KEY, String(value));
      else localStorage.removeItem(KEY);
    } catch {
      // storage full: the counter still works for this session
    }
  }, []);

  return [round, setRound];
}
