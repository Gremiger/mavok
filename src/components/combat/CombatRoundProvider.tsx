"use client";

import type { ReactNode } from "react";
import { useCombatRound } from "@/hooks/useCombatRound";
import { CombatRoundContext } from "@/lib/context";

/** One combat round for Combate and the FAB. Mount only after the character loads (reads LocalStorage). */
export function CombatRoundProvider({ children }: { children: ReactNode }) {
  return <CombatRoundContext.Provider value={useCombatRound()}>{children}</CombatRoundContext.Provider>;
}
