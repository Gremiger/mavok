"use client";

import { toast } from "sonner";
import { useCharacterContext, useCombatRoundContext } from "@/lib/context";
import { isIncapacitated } from "@/lib/ruleEdges";
import type { Character } from "@/lib/types";

/** Rage uses as toggles; rebuilt from `remaining` when the stored slots don't match the total. */
export function rageSlots({ slots, total, remaining }: Character["resources"]["rpiRages"]): boolean[] {
  return slots?.length === total ? slots : Array.from({ length: total }, (_, i) => i < remaining);
}

/** A Short Rest gives back one use (XPHB), whichever slots are the spent ones. */
export function regainRageUse(rages: Character["resources"]["rpiRages"]): Character["resources"]["rpiRages"] {
  const slots = rageSlots(rages);
  const spent = slots.indexOf(false);
  if (spent < 0) return rages;
  const next = slots.map((s, i) => s || i === spent);
  return { ...rages, slots: next, remaining: next.filter(Boolean).length };
}

/** Enter or end Rage with its costs. Every Rage button goes through here (Combate, Mesa, FAB). */
export function useToggleRage() {
  const { character, updateResources } = useCharacterContext();
  const { round, used, toggleUsed, setRageStart } = useCombatRoundContext();

  return () => {
    if (!character) return;
    const before = character.resources.rpiRages;
    if (before.active) {
      updateResources({ rpiRages: { ...before, active: false } });
      setRageStart(0);
      toast("Rage desactivado", { icon: "💨" });
      return;
    }
    if (isIncapacitated(character)) {
      toast("No podés entrar en Rage: estás Incapacitated o en 0 HP");
      return;
    }
    // Entering Rage spends a use (XPHB); the last available slot goes first, like the pips read.
    const slots = rageSlots(before);
    const spent = slots.lastIndexOf(true);
    if (spent < 0) {
      toast("No te quedan usos de Rage");
      return;
    }
    const newSlots = slots.map((s, i) => (i === spent ? false : s));
    updateResources({
      rpiRages: { ...before, active: true, slots: newSlots, remaining: newSlots.filter(Boolean).length },
    });
    setRageStart(round);
    // Entering Rage takes the Bonus Action (XPHB).
    const markedBonus = round > 0 && !used.includes("bonus");
    if (markedBonus) toggleUsed("bonus");
    toast("Rage activado · 1 uso gastado", {
      icon: "🔥",
      action: {
        label: "Deshacer",
        onClick: () => {
          updateResources({ rpiRages: before });
          setRageStart(0);
          if (markedBonus) toggleUsed("bonus");
        },
      },
    });
  };
}
