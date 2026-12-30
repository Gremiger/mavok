"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Flame,
  Dices,
  HeartPulse,
  Heart,
  Shield,
  Sword,
  Swords,
  BookOpenCheck,
  Dumbbell,
  Zap,
  X,
} from "lucide-react";
import { useCharacterContext, useCombatRoundContext, useThemeContext } from "@/lib/context";
import { useToggleRage } from "@/hooks/useRage";
import { HIDDEN_FAB, useHiddenOnScroll } from "@/hooks/useHiddenOnScroll";
import { useLongPress } from "@/hooks/useLongPress";
import { Modal } from "@/components/ui/Modal";
import { HpModal } from "@/components/combat/HpModal";
import { CanIModal } from "@/components/sheet/CanIModal";
import { QuickActionsPicker } from "@/components/ui/QuickActionsPicker";
import { pinnedActionKey, pinnedActionLabel } from "@/lib/quickActions";
import { rollAttackHit, rollAttackDamage } from "@/lib/attackRoll";
import { ruleEdge } from "@/lib/ruleEdges";
import { spendHitDie } from "@/lib/hitDice";
import { abilityModifier } from "@/lib/utils";
import { BARBARIAN_LEVELS } from "@/data/barbarian-progression";
import type { PinnedAction } from "@/lib/types";

function iconFor(action: PinnedAction) {
  switch (action.type) {
    case "rage":
      return Flame;
    case "hitDice":
      return Dices;
    case "hpAdjust":
      return HeartPulse;
    case "canI":
      return Dumbbell;
    case "resource":
      return action.resource === "healerKit" ? Heart : Shield;
    case "attackRoll":
      return Sword;
    case "attackDamage":
      return Swords;
    case "attackDefinition":
      return BookOpenCheck;
  }
}

export function QuickActionsFab({ activeTab }: { activeTab: string }) {
  const { character, updateCombat, updateResources, updateQuickActions } =
    useCharacterContext();
  const { round, countAttack } = useCombatRoundContext();
  const toggleRage = useToggleRage();
  const hidden = useHiddenOnScroll();
  const { diceRollMode } = useThemeContext();
  const [expanded, setExpanded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [hpModalOpen, setHpModalOpen] = useState(false);
  const [canIOpen, setCanIOpen] = useState(false);
  const [definitionAction, setDefinitionAction] = useState<PinnedAction | null>(
    null
  );
  const [prevActiveTab, setPrevActiveTab] = useState(activeTab);
  const longPress = useLongPress(() => setPickerOpen(true));

  if (activeTab !== prevActiveTab) {
    setPrevActiveTab(activeTab);
    setExpanded(false);
  }

  if (!character) return null;

  const { combat, resources, meta, attacks, quickActions } = character;
  const rageActive = resources.rpiRages.active;
  const rageDamage =
    BARBARIAN_LEVELS.find((l) => l.level === meta.level)?.rageDamage ?? 2;
  const conMod = abilityModifier(character.attributes.con);

  async function execute(action: PinnedAction) {
    switch (action.type) {
      case "rage":
        toggleRage();
        break;
      case "hitDice": {
        const result = await spendHitDie(combat, conMod);
        if (!result) break;
        updateCombat(result.combat);
        toast(`+${result.healing} HP curados`, { icon: "💚" });
        break;
      }
      case "hpAdjust":
        setHpModalOpen(true);
        break;
      case "canI":
        setCanIOpen(true);
        break;
      case "resource": {
        const res = resources[action.resource];
        if (res.remaining <= 0) break;
        updateResources({
          [action.resource]: { ...res, remaining: res.remaining - 1 },
        });
        toast(
          action.resource === "healerKit"
            ? "Kit de sanador usado"
            : "Resistencia pétrea usada",
          { icon: "🩹" }
        );
        break;
      }
      case "attackRoll": {
        const attack = attacks.find((a) => a.id === action.attackId);
        if (!attack) break;
        const roll = await rollAttackHit(
          attack,
          {
            edge: ruleEdge(character!, { kind: "attack", attack }).edge,
            exhaustionLevel: combat.exhaustionLevel,
          },
          diceRollMode
        );
        if (round > 0) countAttack(attack.properties.includes("Light"));
        toast(`${attack.name}: ${roll.total} (${roll.rolls.join(", ")})`, {
          icon: "🎲",
        });
        break;
      }
      case "attackDamage": {
        const attack = attacks.find((a) => a.id === action.attackId);
        if (!attack) break;
        const roll = await rollAttackDamage(
          attack,
          { rageActive, rageDamage, scores: character!.attributes },
          diceRollMode
        );
        toast(`${attack.name}: ${roll.total} daño`, { icon: "🎲" });
        break;
      }
      case "attackDefinition":
        setDefinitionAction(action);
        break;
    }
    setExpanded(false);
  }

  const definitionAttack =
    definitionAction?.type === "attackDefinition"
      ? attacks.find((a) => a.id === definitionAction.attackId)
      : undefined;

  return (
    <>
      <div className={`fixed right-4 bottom-safe-fab z-40 flex flex-col items-end gap-2 transition ${hidden && !expanded ? HIDDEN_FAB : ""}`}>
        {expanded &&
          quickActions.map((action) => {
            const Icon = iconFor(action);
            return (
              <button
                key={pinnedActionKey(action)}
                onClick={() => execute(action)}
                className="flex items-center gap-2 pl-3 pr-4 py-2 rounded-full bg-card border border-border shadow-lg text-sm text-foreground active:scale-95 transition-transform"
              >
                <Icon size={16} strokeWidth={1.5} className="text-accent" />
                {pinnedActionLabel(action, attacks)}
              </button>
            );
          })}
        <button
          {...longPress.handlers}
          onClick={() => {
            if (longPress.wasLongPress()) return;
            setExpanded((e) => !e);
          }}
          className="w-14 h-14 rounded-full btn-primary shadow-xl flex items-center justify-center active:scale-95 transition-transform select-none [-webkit-touch-callout:none]"
          aria-label="Acciones rápidas"
        >
          {expanded ? <X size={24} strokeWidth={1.5} /> : <Zap size={24} strokeWidth={1.5} />}
        </button>
      </div>

      <HpModal
        open={hpModalOpen}
        onClose={() => setHpModalOpen(false)}
        currentHp={combat.currentHp}
        maxHp={combat.maxHp}
        tempHp={combat.tempHp}
        onApply={(hp, temp) => updateCombat({ currentHp: hp, tempHp: temp })}
      />

      <CanIModal open={canIOpen} onClose={() => setCanIOpen(false)} />

      <QuickActionsPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        selected={quickActions}
        attacks={attacks}
        onSave={updateQuickActions}
      />

      <Modal
        open={definitionAction !== null}
        onClose={() => setDefinitionAction(null)}
        title={definitionAttack?.name ?? ""}
      >
        {definitionAttack && (
          <p className="text-sm text-foreground/80 leading-relaxed">
            <span className="font-heading text-accent">
              {definitionAttack.mastery}:
            </span>{" "}
            {definitionAttack.masteryEffect}
          </p>
        )}
      </Modal>
    </>
  );
}
