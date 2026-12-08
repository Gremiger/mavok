"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { useCharacterContext } from "@/lib/context";
import { useEffects } from "@/components/effects/EffectsProvider";
import { spendHitDie as computeHitDieSpend } from "@/lib/hitDice";
import { abilityModifier } from "@/lib/utils";

export type RestKind = "short" | "long";

/** Short and long rest modals, shared by Combate and Ajustes. */
export function RestModals({
  open,
  onClose,
}: {
  open: RestKind | null;
  onClose: () => void;
}) {
  const { character, update, updateCombat } = useCharacterContext();
  const { play } = useEffects();
  const [shortRestLog, setShortRestLog] = useState<string[]>([]);
  // Each short rest starts with an empty log (reset in render, not in an effect).
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open === "short") setShortRestLog([]);
  }

  if (!character) return null;

  const conMod = abilityModifier(character.attributes.con);

  async function spendHitDie() {
    const result = await computeHitDieSpend(character!.combat, conMod);
    if (!result) return;
    updateCombat(result.combat);
    setShortRestLog((prev) => [
      `1d12+${conMod} = ${result.rollTotal} → ${result.healing} HP (${result.combat.currentHp}/${character!.combat.maxHp})`,
      ...prev,
    ]);
    toast(`+${result.healing} HP curados`, { icon: "💚" });
  }

  function applyLongRest() {
    const hitDiceRecovery = Math.max(
      1,
      Math.floor(character!.combat.hitDice.total / 2)
    );
    updateCombat({
      currentHp: character!.combat.maxHp,
      tempHp: 0,
      hitDice: {
        ...character!.combat.hitDice,
        remaining: Math.min(
          character!.combat.hitDice.remaining + hitDiceRecovery,
          character!.combat.hitDice.total
        ),
      },
      deathSaves: { successes: 0, failures: 0 },
      conditions: [],
      exhaustionLevel: Math.max(0, character!.combat.exhaustionLevel - 1),
    });
    update((c) => ({
      ...c,
      weaponMasteryUsedThisRest: false,
      resources: {
        ...c.resources,
        rpiRages: {
          ...c.resources.rpiRages,
          remaining: c.resources.rpiRages.total,
          active: false,
          slots: Array(c.resources.rpiRages.total).fill(true),
        },
        stoneEndurance: {
          ...c.resources.stoneEndurance,
          remaining: c.resources.stoneEndurance.total,
        },
        largeForm: { ...c.resources.largeForm, remaining: c.resources.largeForm.total, active: false },
      },
      inventory: c.inventory.map((item) =>
        item.grantedAction?.charges
          ? {
              ...item,
              grantedAction: {
                ...item.grantedAction,
                charges: {
                  ...item.grantedAction.charges,
                  remaining: item.grantedAction.charges.total,
                },
              },
            }
          : item
      ),
    }));
    onClose();
    toast.success("Descanso largo completado");
    play("long-rest");
  }

  return (
    <>
      {/* Short Rest Modal */}
      <Modal
        open={open === "short"}
        onClose={onClose}
        title="Descanso corto"
      >
        <div className="space-y-3">
          <div className="text-center">
            <span className="text-sm">HP: </span>
            <span className="font-numeric text-accent text-lg">
              {character.combat.currentHp}/{character.combat.maxHp}
            </span>
          </div>
          <div className="text-center">
            <span className="text-sm">Dados de golpe: </span>
            <span className="font-numeric text-accent">
              {character.combat.hitDice.remaining}/
              {character.combat.hitDice.total}
            </span>
          </div>

          <button
            onClick={spendHitDie}
            disabled={
              character.combat.hitDice.remaining <= 0 ||
              character.combat.currentHp >= character.combat.maxHp
            }
            className="w-full py-3 btn-primary rounded-lg font-heading disabled:opacity-50 active:scale-95 transition-transform"
          >
            Gastar dado de golpe (1d12+{conMod})
          </button>

          {shortRestLog.length > 0 && (
            <div className="space-y-1">
              {shortRestLog.map((log, i) => (
                <p
                  key={i}
                  className={`text-xs ${i === 0 ? "text-foreground" : "text-muted"}`}
                >
                  {log}
                </p>
              ))}
            </div>
          )}

          <button
            onClick={() => {
              // XPHB: regain 1 Rage use on short rest
              const rages = character.resources.rpiRages;
              if (rages.remaining < rages.total) {
                const newRemaining = Math.min(rages.remaining + 1, rages.total);
                const newSlots = rages.slots.map((s, i) => i < newRemaining ? true : s);
                update((c) => ({
                  ...c,
                  resources: {
                    ...c.resources,
                    rpiRages: {
                      ...c.resources.rpiRages,
                      remaining: newRemaining,
                      slots: newSlots,
                    },
                  },
                }));
                toast("Rage +1 recuperado", { icon: "🔥" });
              }
              update((c) => ({
                ...c,
                inventory: c.inventory.map((item) =>
                  item.grantedAction?.charges?.recharge === "short"
                    ? {
                        ...item,
                        grantedAction: {
                          ...item.grantedAction,
                          charges: {
                            ...item.grantedAction.charges,
                            remaining: item.grantedAction.charges.total,
                          },
                        },
                      }
                    : item
                ),
              }));
              onClose();
              play("short-rest");
            }}
            className="w-full py-2 text-sm text-muted border border-border rounded-lg"
          >
            Terminar descanso
          </button>
        </div>
      </Modal>

      {/* Long Rest Modal */}
      <Modal
        open={open === "long"}
        onClose={onClose}
        title="Descanso largo"
      >
        <div className="space-y-3">
          <p className="text-sm">Se restaurará:</p>
          <ul className="text-sm space-y-1">
            <li>
              HP → {character.combat.maxHp}/{character.combat.maxHp}
            </li>
            <li>
              Rage → {character.resources.rpiRages.total}/
              {character.resources.rpiRages.total}
            </li>
            <li>
              {"Stone's Endurance"} → {character.resources.stoneEndurance.total}/{character.resources.stoneEndurance.total}
            </li>
            <li>
              Dados de golpe: +
              {Math.max(1, Math.floor(character.combat.hitDice.total / 2))}
            </li>
            <li>Death saves → reset</li>
            <li>Condiciones → eliminadas</li>
          </ul>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="flex-1 py-2 text-sm border border-border rounded-lg text-muted"
            >
              Cancelar
            </button>
            <button
              onClick={applyLongRest}
              className="flex-1 py-2 btn-primary rounded-lg font-heading active:scale-95 transition-transform"
            >
              Confirmar
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
