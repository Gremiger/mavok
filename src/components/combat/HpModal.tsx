"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { haptics, tapHaptic } from "@/lib/haptics";
import { useCharacterContext } from "@/lib/context";
import { rollDiceMode } from "@/lib/rollWithMode";
import { applyDamage } from "@/lib/damage";
import { abilityModifier } from "@/lib/utils";

export function HpModal({
  open,
  onClose,
  currentHp,
  maxHp,
  tempHp,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  currentHp: number;
  maxHp: number;
  tempHp: number;
  onApply: (newHp: number, newTempHp: number) => void;
}) {
  const { character, update, updateResources } = useCharacterContext();
  const [mode, setMode] = useState<"damage" | "heal" | "temp">("damage");
  const [amount, setAmount] = useState("");
  // Rage's Resistance covers Bludgeoning, Piercing and Slashing; most hits are one of them.
  const [resistant, setResistant] = useState(true);
  const [stoneRoll, setStoneRoll] = useState<number | null>(null);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setResistant(true);
      setStoneRoll(null);
    }
  }

  const raging = !!character?.resources.rpiRages.active;
  const stone = character?.resources.stoneEndurance;
  const canStone =
    !!stone && stone.remaining > 0 && !!character?.features.some((f) => f.name === "Stone's Endurance");
  const conMod = character ? abilityModifier(character.attributes.con) : 0;
  const val = parseInt(amount);
  const preview =
    mode === "damage" && val > 0
      ? applyDamage({ amount: val, reduction: stoneRoll ?? 0, resistant: raging && resistant, hp: currentHp, temp: tempHp })
      : null;

  async function rollStone() {
    // Text roll: the 3D dice (z-95) would play hidden behind this sheet (z-100).
    const { roll } = await rollDiceMode(`1d12${conMod >= 0 ? "+" : ""}${conMod}`, "text");
    setStoneRoll(roll.total);
  }

  function apply() {
    const effectiveMode = mode;
    if (isNaN(val) || val <= 0) return;

    if (effectiveMode === "temp") {
      onApply(currentHp, Math.max(tempHp, val));
    } else if (effectiveMode === "heal") {
      onApply(Math.min(currentHp + val, maxHp), tempHp);
      haptics.heal();
    } else {
      const { hp: newHp, temp: newTemp } = preview!;
      // The reaction is spent when the damage lands, so closing the sheet without applying keeps it.
      if (stoneRoll !== null && stone) updateResources({ stoneEndurance: { ...stone, remaining: stone.remaining - 1 } });
      onApply(newHp, newTemp);
      if (newHp === 0 && currentHp > 0) haptics.down(); else haptics.damage();
    }
    // Restores the values this modal opened with; a mistyped hit is the common case.
    const usedStone = effectiveMode === "damage" && stoneRoll !== null && stone;
    const undo = {
      label: "Deshacer",
      onClick: () => {
        onApply(currentHp, tempHp);
        // Dropping to 0 HP may have ended the Rage (useCharacter): bring it back with the HP.
        update((c) => ({
          ...c,
          resources: {
            ...c.resources,
            rpiRages: { ...c.resources.rpiRages, active: c.resources.rpiRages.active || raging },
            stoneEndurance: usedStone ? stone : c.resources.stoneEndurance,
          },
        }));
      },
    };
    if (effectiveMode === "damage") toast(`-${preview!.taken} HP`, { icon: "💥", action: undo });
    else if (effectiveMode === "heal") toast(`+${val} HP`, { icon: "💚", action: undo });
    else toast(`Temp HP: ${Math.max(tempHp, val)}`, { icon: "🛡️", action: undo });
    setAmount("");
    setStoneRoll(null);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Puntos de golpe">
      <div className="space-y-4">
        <div className="flex gap-2">
          {(["damage", "heal", "temp"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-2 rounded-full text-sm font-heading transition-colors ${
                mode === m
                  ? m === "damage"
                    ? "bg-danger text-background"
                    : m === "heal"
                      ? "bg-success text-background"
                      : "btn-primary"
                  : "bg-card border border-border text-muted"
              }`}
            >
              {m === "damage" ? "Daño" : m === "heal" ? "Curar" : "Temp HP"}
            </button>
          ))}
        </div>

        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 4))}
          onKeyDown={(e) => {
            if (e.key === "Enter") apply();
          }}
          placeholder="Cantidad"
          className="w-full bg-background border border-border rounded-lg p-3 text-center text-2xl font-heading text-foreground"
          autoFocus
        />

        <div className="flex gap-2">
          {[1, 5, 10].map((n) => (
            <button
              key={n}
              onClick={() =>
                setAmount((prev) =>
                  String((parseInt(prev) || 0) + n)
                )
              }
              className="flex-1 py-2 bg-card border border-border rounded-full text-sm text-foreground active:scale-95 transition-transform"
            >
              +{n}
            </button>
          ))}
        </div>

        {mode === "damage" && (raging || canStone) && (
          <div className="flex flex-wrap gap-2">
            {raging && (
              <button
                type="button"
                aria-pressed={resistant}
                onClick={() => setResistant((r) => !r)}
                className={`flex-1 py-2 px-2 rounded-lg text-xs border ${resistant ? "border-cord text-cord" : "border-border text-muted"}`}
              >
                {resistant ? "½ Resistencia (Rage)" : "Sin resistencia"}
                <span className="block text-muted">Bludgeoning · Piercing · Slashing</span>
              </button>
            )}
            {(canStone || stoneRoll !== null) && (
              <button
                type="button"
                onClick={stoneRoll === null ? rollStone : () => setStoneRoll(null)}
                className={`flex-1 py-2 px-2 rounded-lg text-xs border ${stoneRoll !== null ? "border-accent text-accent" : "border-border text-muted"}`}
              >
                {stoneRoll === null ? "Stone's Endurance" : `−${stoneRoll} Stone's Endurance`}
                <span className="block text-muted">
                  {stoneRoll === null ? `Reacción · 1d12${conMod >= 0 ? "+" : ""}${conMod} · ${stone!.remaining}/${stone!.total}` : "tocá para quitar"}
                </span>
              </button>
            )}
          </div>
        )}

        {preview && (stoneRoll !== null || (raging && resistant)) && (
          <p className="text-center text-sm text-muted">
            {val}
            {stoneRoll !== null && ` − ${stoneRoll}`}
            {raging && resistant && " → ½"} = <span className="font-numeric text-foreground">{preview.taken}</span> de daño
          </p>
        )}

        <button
          ref={tapHaptic}
          onClick={apply}
          className="w-full py-3 btn-primary rounded-lg font-heading active:scale-95 transition-transform"
        >
          Aplicar
        </button>
      </div>
    </Modal>
  );
}
