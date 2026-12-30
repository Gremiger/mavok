"use client";

import { useRef, useState } from "react";
import { useLongPress } from "@/hooks/useLongPress";
import { motion } from "framer-motion";
import { useCharacterContext, useCombatRoundContext, useThemeContext } from "@/lib/context";
import { Tag } from "@/components/ui/Tag";
import { CompactRow } from "@/components/ui/CompactRow";
import { GhostChip } from "@/components/ui/GhostChip";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import { Modal } from "@/components/ui/Modal";
import { Markdown } from "@/components/ui/Markdown";
import { CombatVitals } from "@/components/combat/CombatVitals";
import { HpModal } from "@/components/combat/HpModal";
import { AttackRow } from "@/components/combat/AttackRow";
import { DiceRoller } from "@/components/combat/DiceRoller";
import { GrappleModal } from "@/components/combat/GrappleModal";
import { StandardActionsModal } from "@/components/combat/StandardActionsModal";
import { AttackFormModal } from "@/components/combat/AttackFormModal";
import { GrantedActionCard } from "@/components/combat/GrantedActionCard";
import { WeaponHand } from "@/components/combat/WeaponHand";
import { WeaponRadial } from "@/components/combat/WeaponRadial";
import { ViewToggle } from "@/components/ui/ViewToggle";
import { useViewPref } from "@/hooks/useViewPref";
import { CONDITIONS } from "@/data/conditions";
import { CONDITION_GROUPS } from "@/data/condition-groups";
import { BARBARIAN_LEVELS } from "@/data/barbarian-progression";
import type { Attack, InventoryItem } from "@/lib/types";
import { formatModifier, getEquippedGrantedActions } from "@/lib/utils";
import { computeAttackMagicBonus, sumMagicBonus } from "@/lib/recalculate";
import type { DiceRoll } from "@/lib/dice";
import { rollD20WithRuleEdge, rollDiceMode } from "@/lib/rollWithMode";
import { exhaustionPenalty } from "@/lib/exhaustion";
import { currentSpeed, unarmedSaveDC } from "@/lib/strength";
import { ruleEdge, damageRiders, featureTiming, isIncapacitated, autoFailSave, type FeatureTiming } from "@/lib/ruleEdges";
import { stripMarkdown } from "@/lib/markdown";
import type { Feature } from "@/lib/types";
import { toggleVersatileDamage } from "@/lib/attackRoll";
import { toast } from "sonner";
import { useEffects } from "@/components/effects/EffectsProvider";
import { Swords, Dices, Maximize2 } from "lucide-react";
import { TableMode } from "@/components/combat/TableMode";
import { RollEdgeToggle } from "@/components/ui/RollEdgeToggle";
import { RestModals, type RestKind } from "@/components/rest/RestModals";
import type { TurnItem } from "@/hooks/useCombatRound";
import { warriorDiceTotal } from "@/lib/hitDice";
import { WarriorDiceModal } from "@/components/combat/WarriorDiceModal";
import { rageSlots, useToggleRage } from "@/hooks/useRage";
import { TurnGuide } from "@/components/combat/TurnGuide";
import type { StepAction } from "@/lib/turnGuide";

// Light's extra attack drops the ability modifier unless it's negative (XPHB), so only a "+N" goes.
function baseDice(damage: string): string {
  return damage.replace(/\s*\+\s*\d+\s*$/, "").trim();
}

export function CombatTab() {
  const {
    character,
    update,
    updateCombat,
    updateResources,
    updateMeta,
    addAttack,
    updateAttack,
    removeAttack,
    moveAttack,
    updateInventoryItem,
  } = useCharacterContext();
  const { magicItemIndicator, diceRollMode } = useThemeContext();
  const { flashy } = useEffects();
  const [stampCondition, setStampCondition] = useState<string | null>(null);
  const [hpModalOpen, setHpModalOpen] = useState(false);
  const [conditionModalOpen, setConditionModalOpen] = useState(false);
  const [viewingCondition, setViewingCondition] = useState<string | null>(
    null
  );
  const [conditionFilter, setConditionFilter] = useState("");
  const [exhaustionExpanded, setExhaustionExpanded] = useState(false);
  const [tempHpInput, setTempHpInput] = useState(false);
  const [tempAcMod, setTempAcMod] = useState(0);
  const [acModalOpen, setAcModalOpen] = useState(false);
  const [standardActionsOpen, setStandardActionsOpen] = useState<"actions" | "bonus" | "reactions" | null>(null);
  const [stoneEnduranceEditing, setStoneEnduranceEditing] = useState(false);
  const [healerKitEditing, setHealerKitEditing] = useState(false);
  const [attackModalState, setAttackModalState] = useState<
    "add" | Attack | null
  >(null);
  const [stoneEndurancePulseKey, setStoneEndurancePulseKey] = useState(0);
  const [healerKitPulseKey, setHealerKitPulseKey] = useState(0);
  const [attacksForceOpenKey, setAttacksForceOpenKey] = useState(0);
  const [dadosForceOpenKey, setDadosForceOpenKey] = useState(0);
  const [initiativeRoll, setInitiativeRoll] = useState<DiceRoll | null>(null);
  const attacksSectionRef = useRef<HTMLDivElement>(null);
  const dadosSectionRef = useRef<HTMLDivElement>(null);
  const tempHpInputRef = useRef<HTMLInputElement>(null);
  const stoneEnduranceLongPress = useLongPress(() =>
    setStoneEnduranceEditing(true)
  );
  const healerKitLongPress = useLongPress(() => setHealerKitEditing(true));
  const [attacksView, setAttacksView] = useViewPref("attacksView");
  const [handSelectedId, setHandSelectedId] = useState<string | null>(null);
  const {
    round, setRound, used: turnUsed, toggleUsed: toggleTurnUsed, rageStart, setRageStart, marks, countAttack, toggleRider,
  } = useCombatRoundContext();
  const toggleRageActive = useToggleRage();
  const [tableModeOpen, setTableModeOpen] = useState(false);
  const [restOpen, setRestOpen] = useState<RestKind | null>(null);
  const [offhandId, setOffhandId] = useState<string | null>(null);
  const [oaId, setOaId] = useState<string | null>(null);
  const [grappleOpen, setGrappleOpen] = useState(false);
  const [warriorOpen, setWarriorOpen] = useState(false);
  const [openFeature, setOpenFeature] = useState<string | null>(null);

  if (!character) return null;

  const { combat, resources, meta, attacks } = character;
  const { stoneEndurance, healerKit } = resources;
  const largeForm = resources.largeForm;
  const rageActive = resources.rpiRages.active;
  const rageDamage =
    BARBARIAN_LEVELS.find((l) => l.level === meta.level)?.rageDamage ?? 2;
  // The hand needs at least two weapons to be worth fanning.
  const showHand = attacksView === "hand" && attacks.length >= 2;
  const handSelected = showHand ? attacks.find((a) => a.id === handSelectedId) : undefined;
  const hasRecklessAttack = character.features.some(
    (f) => f.name === "Reckless Attack"
  );
  // The weapon picked in the hand/wheel; the list view has no selection.
  const selectedAttack =
    attacksView === "radial" && attacks.length >= 2
      ? attacks.find((a) => a.id === handSelectedId) ?? attacks[0]
      : handSelected;
  const lightAttacks = attacks.filter((a) => a.properties.includes("Light"));
  // XPHB Light: the Bonus Action attack follows an Attack action made with a Light weapon.
  // Once made this turn it stays open, whatever weapon is picked afterwards.
  const offhandReady = marks.lightHit || !!selectedAttack?.properties.includes("Light");
  const offhandWeapon =
    lightAttacks.find((a) => a.id === offhandId) ??
    lightAttacks.find((a) => a.id !== selectedAttack?.id) ??
    lightAttacks[0];
  // Opportunity Attacks are melee; a thrown-only entry ("20/60 ft") can't make one.
  const meleeAttacks = attacks.filter((a) => !a.range.includes("/"));
  const oaWeapon =
    meleeAttacks.find((a) => a.id === oaId) ??
    (selectedAttack && meleeAttacks.includes(selectedAttack) ? selectedAttack : meleeAttacks[0]);
  const hasLargeForm = character.features.some((f) => f.name === "Large Form" && f.level <= meta.level);
  const warriorTotal = warriorDiceTotal(meta.level);
  const warriorLeft = Math.max(0, warriorTotal - resources.warriorDiceSpent);
  const canUseWarriorDice = warriorLeft > 0 && combat.currentHp < combat.maxHp && !isIncapacitated(character);
  const featuresAt = (t: FeatureTiming) =>
    character.features.filter((f) => f.level <= meta.level && featureTiming(f) === t);

  const slots = rageSlots(resources.rpiRages);

  const char = character;
  // Once-per-turn riders are only locked during combat: outside it there's no turn to reset them.
  const turnTracking = round > 0 ? { usedRiders: marks.riders, onToggleRider: toggleRider } : {};
  const attacksPerAction = character.features.some((f) => f.name === "Extra Attack" && f.level <= meta.level) ? 2 : 1;
  // XPHB Rage: it lasts to the end of your next turn unless that turn you attack, force a save or take a Bonus Action.
  const rageExtended = rageStart === round || marks.attacks > 0 || turnUsed.includes("bonus");
  function renderAttackRow(a: Attack, i: number) {
    return (
      <AttackRow
        key={a.id}
        attack={a}
        rageActive={rageActive}
        rageDamage={rageDamage}
        attributes={char.attributes}
        edge={ruleEdge(char, { kind: "attack", attack: a })}
        riders={damageRiders(char, a, rageDamage)}
        {...turnTracking}
        onHitRolled={() => round > 0 && countAttack(a.properties.includes("Light"))}
        exhaustionLevel={combat.exhaustionLevel}
        attackMagicBonus={computeAttackMagicBonus(char, a, "attack")}
        damageMagicBonus={computeAttackMagicBonus(char, a, "damage")}
        onToggleVersatile={() =>
          updateAttack(a.id, toggleVersatileDamage(a))
        }
        onEdit={() => setAttackModalState(a)}
        onDelete={() => {
          const index = attacks.findIndex((x) => x.id === a.id);
          removeAttack(a.id);
          toast(`${a.name} eliminado`, {
            action: {
              label: "Deshacer",
              onClick: () =>
                update((c) => {
                  const next = [...c.attacks];
                  next.splice(index, 0, a);
                  return { ...c, attacks: next };
                }),
            },
          });
        }}
        onMoveUp={i > 0 ? () => moveAttack(a.id, "up") : undefined}
        onMoveDown={
          i < attacks.length - 1 ? () => moveAttack(a.id, "down") : undefined
        }
      />
    );
  }

  /** A weapon picker plus one rollable row: the off-hand attack and the Opportunity Attack. */
  function renderPickedAttack(opts: {
    options: Attack[];
    picked: Attack;
    onPick: (id: string) => void;
    attack: Attack;
    riders: boolean;
    onHitRolled: () => void;
  }) {
    return (
      <div className="space-y-1.5">
        {opts.options.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {opts.options.map((a) => (
              <GhostChip key={a.id} solid={a.id === opts.picked.id} onClick={() => opts.onPick(a.id)}>
                {a.name}
              </GhostChip>
            ))}
          </div>
        )}
        <AttackRow
          attack={opts.attack}
          rageActive={rageActive}
          rageDamage={rageDamage}
          attributes={char.attributes}
          edge={ruleEdge(char, { kind: "attack", attack: opts.attack })}
          riders={opts.riders ? damageRiders(char, opts.attack, rageDamage) : []}
          {...turnTracking}
          onHitRolled={opts.onHitRolled}
          showLightHint={false}
          exhaustionLevel={combat.exhaustionLevel}
          attackMagicBonus={computeAttackMagicBonus(char, opts.picked, "attack")}
          damageMagicBonus={computeAttackMagicBonus(char, opts.picked, "damage")}
        />
      </div>
    );
  }

  const markTurn = (item: TurnItem) => round > 0 && !turnUsed.includes(item) && toggleTurnUsed(item);

  function toggleLargeForm() {
    if (largeForm.active) {
      updateResources({ largeForm: { ...largeForm, active: false } });
      return;
    }
    if (largeForm.remaining <= 0) return;
    updateResources({ largeForm: { ...largeForm, active: true, remaining: largeForm.remaining - 1 } });
    const markedBonus = round > 0 && !turnUsed.includes("bonus");
    if (markedBonus) toggleTurnUsed("bonus");
    toast("Large Form · 1 uso gastado", {
      action: {
        label: "Deshacer",
        onClick: () => {
          updateResources({ largeForm });
          if (markedBonus) toggleTurnUsed("bonus");
        },
      },
    });
  }

  async function spendWarriorDice(dice: number) {
    setWarriorOpen(false);
    const { roll } = await rollDiceMode(`${dice}d12`, diceRollMode);
    const healed = Math.min(roll.total, combat.maxHp - combat.currentHp);
    const apply = (sign: 1 | -1) =>
      update((c) => ({
        ...c,
        combat: { ...c.combat, currentHp: Math.max(0, Math.min(c.combat.maxHp, c.combat.currentHp + sign * healed)) },
        resources: { ...c.resources, warriorDiceSpent: Math.max(0, c.resources.warriorDiceSpent + sign * dice) },
      }));
    apply(1);
    const markedBonus = round > 0 && !turnUsed.includes("bonus");
    if (markedBonus) toggleTurnUsed("bonus");
    toast(`Warrior of the Gods: ${roll.total} (${roll.rolls.join(", ")}) · +${healed} HP`, {
      icon: "💚",
      action: {
        label: "Deshacer",
        onClick: () => {
          apply(-1);
          if (markedBonus) toggleTurnUsed("bonus");
        },
      },
    });
  }

  function onTurnAction(action: Exclude<StepAction, "skip">) {
    const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    switch (action) {
      case "reckless-on":
        updateCombat({ recklessActive: true });
        break;
      case "go-attacks":
        scrollTo("mesa-attacks");
        break;
      case "grapple":
        setGrappleOpen(true);
        break;
      case "go-offhand":
        scrollTo("mesa-offhand");
        break;
      case "other-action":
        markTurn("action");
        break;
      case "rage":
        toggleRageActive();
        break;
      case "large-form":
        toggleLargeForm();
        break;
      case "warrior-dice":
        setWarriorOpen(true);
        break;
      case "bonus-other":
        markTurn("bonus");
        break;
      case "move":
        markTurn("move");
        break;
      case "end-turn":
        changeRound(round + 1);
        break;
    }
  }

  function renderOffhand() {
    if (!offhandWeapon) return null;
    return renderPickedAttack({
      options: lightAttacks,
      picked: offhandWeapon,
      onPick: setOffhandId,
      attack: { ...offhandWeapon, id: `${offhandWeapon.id}-offhand`, damage: baseDice(offhandWeapon.damage), versatileDamage: null },
      riders: true,
      // The off-hand attack is the Bonus Action, not part of the Attack action's count.
      onHitRolled: () => markTurn("bonus"),
    });
  }

  function renderOpportunity() {
    if (!oaWeapon) return null;
    return renderPickedAttack({
      options: meleeAttacks,
      picked: oaWeapon,
      onPick: setOaId,
      attack: { ...oaWeapon, id: `${oaWeapon.id}-oa` },
      // Divine Fury and Frenzy work only on your own turn; an Opportunity Attack happens on theirs.
      riders: false,
      onHitRolled: () => markTurn("reaction"),
    });
  }

  function renderFeature(f: Feature) {
    const open = openFeature === f.name;
    const text = stripMarkdown(f.description);
    return (
      <div key={f.name}>
        <CompactRow
          name={f.name}
          meta={open ? f.source : text.length > 90 ? `${text.slice(0, 90)}…` : text}
          onClick={() => setOpenFeature(open ? null : f.name)}
          right={<span className="text-muted text-xs">{open ? "−" : "+"}</span>}
        />
        {open && (
          <div className="text-sm text-foreground/85 stone-card rounded-xl p-3 mt-1">
            <Markdown>{f.description}</Markdown>
          </div>
        )}
      </div>
    );
  }

  const recklessRow = hasRecklessAttack && (
    <CompactRow
      name="Reckless Attack"
      meta={
        combat.recklessActive
          ? "Activo hasta tu próximo turno · Ventaja en ataques con FUE · te atacan con Ventaja"
          : "Se decide en tu primer ataque del turno · no gasta acción"
      }
      onClick={() => updateCombat({ recklessActive: !combat.recklessActive })}
      right={
        <GhostChip solid={combat.recklessActive}>
          {combat.recklessActive ? "desactivar" : "activar"}
        </GhostChip>
      }
    />
  );

  // What the rules are doing for you right now, in plain words.
  const riderRef = selectedAttack ?? attacks[0];
  const activeEffects = [
    rageActive &&
      `Rage: Ventaja en pruebas y salvaciones de FUE · Resistencia a Bludgeoning, Piercing y Slashing · +${rageDamage} daño con FUE · sin concentración ni hechizos`,
    rageActive &&
      round > 0 &&
      (rageExtended
        ? "Rage extendida este turno ✓"
        : "⚠️ Rage sin extender: atacá, forzá una salvación o usá una Bonus Action antes de terminar el turno"),
    autoFailSave(character, "str") &&
      `⚠️ ${autoFailSave(character, "str")}: fallás automáticamente las salvaciones de FUE y DES`,
    largeForm.active && "Large Form: tamaño Large · +10 ft de Velocidad · Ventaja en pruebas de FUE",
    combat.recklessActive && "Reckless Attack: Ventaja en ataques con FUE · los ataques contra vos tienen Ventaja",
    ruleEdge(character, { kind: "save", ability: "dex" }).adv.includes("Danger Sense") &&
      "Danger Sense: Ventaja en salvaciones de DES",
    ...(riderRef ? damageRiders(character, riderRef, rageDamage).map((r) => `${r.name}: +${r.dice} · ${r.note}`) : []),
  ].filter((e): e is string => !!e);

  function toggleRageSlot(index: number) {
    const newSlots = [...slots];
    newSlots[index] = !newSlots[index];
    const newRemaining = newSlots.filter(Boolean).length;
    updateResources({
      rpiRages: { ...resources.rpiRages, remaining: newRemaining, slots: newSlots },
    });
  }

  function spendHealerKit() {
    if (resources.healerKit.remaining <= 0) return;
    updateResources({
      healerKit: {
        ...resources.healerKit,
        remaining: resources.healerKit.remaining - 1,
      },
    });
    setHealerKitPulseKey((k) => k + 1);
  }

  function adjustGrantedActionCharges(item: InventoryItem, remaining: number) {
    const grantedAction = item.grantedAction;
    if (!grantedAction?.charges) return;
    updateInventoryItem(item.id, {
      grantedAction: {
        ...grantedAction,
        charges: { ...grantedAction.charges, remaining },
      },
    });
  }

  function spendStoneEndurance() {
    if (resources.stoneEndurance.remaining <= 0) return;
    updateResources({
      stoneEndurance: {
        ...resources.stoneEndurance,
        remaining: resources.stoneEndurance.remaining - 1,
      },
    });
    setStoneEndurancePulseKey((k) => k + 1);
  }

  function addCondition(name: string) {
    if (!combat.conditions.includes(name)) {
      updateCombat({ conditions: [...combat.conditions, name] });
      setStampCondition(name);
    }
    setConditionModalOpen(false);
  }

  function removeCondition(name: string) {
    updateCombat({
      conditions: combat.conditions.filter((c) => c !== name),
    });
  }

  function setExhaustionLevel(next: number) {
    updateCombat({ exhaustionLevel: Math.max(0, Math.min(6, next)) });
    if (next >= 6) {
      toast("Nivel de Exhaustion 6 — tu personaje muere", { icon: "💀" });
    }
  }

  function toggleInspiration() {
    updateMeta({ inspiration: !meta.inspiration });
  }

  function applyTempHp() {
    const val = parseInt(tempHpInputRef.current?.value ?? "");
    if (!isNaN(val) && val >= 0) {
      updateCombat({ tempHp: val });
      setTempHpInput(false);
    }
  }

  // Reckless Attack lasts "until the start of your next turn": a new round ends it.
  function changeRound(next: number) {
    if (combat.recklessActive && (next > round || next === 0)) updateCombat({ recklessActive: false });
    // A forced save can't be seen from here, so ask instead of ending it.
    if (rageActive && round > 0 && next > round && !rageExtended) {
      toast("¿Extendiste la Rage? Sin atacar, forzar una salvación ni usar una Bonus Action, terminó.", {
        icon: "🔥",
        duration: 10000,
        action: {
          label: "Terminar Rage",
          onClick: () => {
            update((c) => ({
              ...c,
              resources: { ...c.resources, rpiRages: { ...c.resources.rpiRages, active: false } },
            }));
            setRageStart(0);
          },
        },
      });
    }
    setRound(next);
    // Raged before initiative: count from the first round.
    if (rageActive && rageStart === 0 && next > 0) setRageStart(next);
  }

  const isDying = combat.currentHp === 0;
  const displayAc = combat.armorClass + tempAcMod;
  const magicAcBonus = sumMagicBonus(character, "ac");
  const speedReduction = 5 * combat.exhaustionLevel;
  const effectiveSpeed = currentSpeed(character);

  async function rollInitiative() {
    const total = combat.initiative + exhaustionPenalty(combat.exhaustionLevel);
    const { roll } = await rollD20WithRuleEdge(total, ruleEdge(char, { kind: "initiative" }).edge, diceRollMode);
    setInitiativeRoll(roll);
  }

  return (
    <div className="p-4 space-y-3">
      {/* Top Bar */}
      <CombatVitals
        isDying={isDying}
        currentHp={combat.currentHp}
        maxHp={combat.maxHp}
        tempHp={combat.tempHp}
        displayAc={displayAc}
        tempAcMod={tempAcMod}
        magicAcBonus={magicAcBonus}
        showExplicitMagicTag={magicItemIndicator === "explicit-tag"}
        initiative={combat.initiative}
        initiativeRoll={initiativeRoll}
        initiativeEdge={ruleEdge(character, { kind: "initiative" })}
        inspiration={meta.inspiration}
        effectiveSpeed={effectiveSpeed}
        speedReduction={speedReduction}
        rage={{
          slots,
          active: rageActive,
          onToggleSlot: toggleRageSlot,
          onToggleActive: toggleRageActive,
        }}
        deathSaves={combat.deathSaves}
        onOpenHp={() => setHpModalOpen(true)}
        onOpenTempHp={() => setTempHpInput(true)}
        onOpenAc={() => setAcModalOpen(true)}
        onRollInitiative={rollInitiative}
        onClearInitiativeRoll={() => setInitiativeRoll(null)}
        onToggleInspiration={toggleInspiration}
        onDeathSavesChange={(s, f) => updateCombat({ deathSaves: { successes: s, failures: f } })}
        onRegainConsciousness={() =>
          updateCombat({ currentHp: 1, deathSaves: { successes: 0, failures: 0 } })
        }
      />

      {attacks.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              setAttacksForceOpenKey((k) => k + 1);
              attacksSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="stone-card rounded-xl py-2.5 flex items-center justify-center gap-2 font-heading text-base text-foreground active:scale-[0.97] transition-transform duration-150"
          >
            <Swords size={16} strokeWidth={1.5} className="text-accent" /> Atacar
          </button>
          <button
            onClick={() => {
              setDadosForceOpenKey((k) => k + 1);
              dadosSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="stone-card rounded-xl py-2.5 flex items-center justify-center gap-2 font-heading text-base text-foreground active:scale-[0.97] transition-transform duration-150"
          >
            <Dices size={16} strokeWidth={1.5} className="text-accent" /> Roll rápido
          </button>
        </div>
      )}

      {/* Round counter + table mode */}
      <div className="stone-card rounded-xl px-3 py-2 flex items-center gap-2">
        {round > 0 ? (
          <>
            <span className="shrink-0 leading-tight">
              <span className="block font-heading italic text-sm text-muted">Ronda</span>
              <span className="block font-numeric text-xs text-muted whitespace-nowrap" title="Ataques de la acción Attack este turno">
                ⚔ {marks.attacks}/{attacksPerAction}
              </span>
            </span>
            <span className="font-numeric font-black text-2xl leading-none min-w-[2ch]">{round}</span>
            <button
              type="button"
              aria-label="Ronda anterior"
              onClick={() => setRound(round - 1)}
              className="w-8 h-8 shrink-0 rounded-lg border border-border text-muted flex items-center justify-center"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => changeRound(round + 1)}
              className="px-3 h-8 rounded-lg btn-primary font-heading text-sm active:scale-95 transition-transform"
            >
              Siguiente
            </button>
            <button
              type="button"
              onClick={() => {
                const last = round;
                changeRound(0);
                toast(`Combate terminado en la ronda ${last}`, {
                  action: { label: "Deshacer", onClick: () => setRound(last) },
                });
              }}
              className="px-2 h-8 text-sm text-muted underline underline-offset-2"
            >
              Fin
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setRound(1)}
            className="font-heading text-sm text-accent"
          >
            Empezar combate · ronda 1
          </button>
        )}
        <button
          type="button"
          onClick={() => setTableModeOpen(true)}
          aria-label="Modo mesa"
          className="ml-auto shrink-0 whitespace-nowrap flex items-center gap-1.5 px-2 h-8 rounded-lg border border-border text-sm text-muted"
        >
          <Maximize2 size={14} strokeWidth={1.75} /> {round === 0 && "Mesa"}
        </button>
      </div>

      <RollEdgeToggle conditions={combat.conditions} />

      {activeEffects.length > 0 && (
        <div className="stone-card rounded-xl px-3 py-2 text-sm space-y-1" aria-label="Efectos activos">
          <p className="font-heading italic text-sm text-muted">Activo ahora · se aplica solo</p>
          {activeEffects.map((e) => (
            <p key={e} className="leading-snug">{e}</p>
          ))}
        </div>
      )}

      <div className="rule-line" />

      {/* Conditions */}
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {combat.conditions.map((c) => (
            <Tag
              key={c}
              label={c}
              stampIn={flashy && c === stampCondition}
              onClick={() =>
                setViewingCondition(viewingCondition === c ? null : c)
              }
              onRemove={() => {
                removeCondition(c);
                toast(`${c} eliminada`, {
                  action: {
                    label: "Deshacer",
                    onClick: () => addCondition(c),
                  },
                });
              }}
            />
          ))}
          {combat.conditions.length === 0 && (
            <span className="italic text-sm text-muted">sin condiciones</span>
          )}
          <GhostChip onClick={() => setConditionModalOpen(true)}>+ Condición</GhostChip>
        </div>
        {viewingCondition && combat.conditions.includes(viewingCondition) && (
          <div className="text-sm text-foreground/85 stone-card rounded-xl p-3">
            <span className="font-heading text-accent">
              {viewingCondition}:
            </span>
            <Markdown>
              {CONDITIONS.find((c) => c.name === viewingCondition)
                ?.description ?? ""}
            </Markdown>
          </div>
        )}
      </div>

      <CompactRow
        name={
          <span className="flex items-center gap-2 min-w-0">
            <span className="truncate min-w-0">Exhaustion</span>
            <span className="flex gap-1 shrink-0" aria-hidden="true">
              {Array.from({ length: 6 }, (_, i) => (
                <span
                  key={i}
                  className={`w-1.5 h-3.5 rounded-sm rotate-[10deg] ${
                    i < combat.exhaustionLevel ? "bg-cord" : "border border-muted/60"
                  }`}
                />
              ))}
            </span>
            <span className="font-numeric text-muted text-xs shrink-0">{combat.exhaustionLevel}/6</span>
          </span>
        }
        onClick={() => setExhaustionExpanded((e) => !e)}
        right={
          <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              aria-label="Reducir Exhaustion"
              onClick={() => setExhaustionLevel(combat.exhaustionLevel - 1)}
              className="w-8 h-8 rounded-lg border border-border text-muted flex items-center justify-center hover:border-accent hover:text-accent transition-colors"
            >
              −
            </button>
            <button
              type="button"
              aria-label="Aumentar Exhaustion"
              onClick={() => setExhaustionLevel(combat.exhaustionLevel + 1)}
              className="w-8 h-8 rounded-lg border border-border text-muted flex items-center justify-center hover:border-accent hover:text-accent transition-colors"
            >
              +
            </button>
          </div>
        }
      />
      {exhaustionExpanded && (
        <div className="text-sm text-foreground/85 stone-card rounded-xl p-3">
          <Markdown>
            {CONDITIONS.find((c) => c.name === "Exhaustion")?.description ??
              ""}
          </Markdown>
        </div>
      )}

      {/* Actions */}
      <div ref={attacksSectionRef}>
      <CollapsibleSection
        title="Acciones"
        defaultOpen
        forceOpenKey={attacksForceOpenKey}
        count={attacks.length}
        aside={
          attacks.length >= 2 ? (
            <ViewToggle
              value={attacksView}
              options={[
                { value: "list", label: "Lista" },
                { value: "hand", label: "Mano" },
                { value: "radial", label: "Radial" },
              ]}
              onChange={setAttacksView}
            />
          ) : undefined
        }
      >
        {recklessRow && <div className="mb-2">{recklessRow}</div>}
        {attacksView === "radial" && attacks.length >= 2 ? (
          (() => {
            const current = attacks.find((a) => a.id === handSelectedId) ?? attacks[0];
            return (
              <WeaponRadial attacks={attacks} selectedId={current.id} onSelect={setHandSelectedId}>
                {renderAttackRow(current, attacks.indexOf(current))}
              </WeaponRadial>
            );
          })()
        ) : showHand ? (
          <>
            <WeaponHand attacks={attacks} selectedId={handSelectedId} onSelect={setHandSelectedId} />
            {handSelected && renderAttackRow(handSelected, attacks.indexOf(handSelected))}
          </>
        ) : (
          attacks.map(renderAttackRow)
        )}
        {offhandReady && (
          <div className="mb-2 rounded-xl border border-accent/50 p-2">
            <p className="font-heading text-sm text-accent mb-1.5">
              Disponible · ataque con la otra mano (Bonus Action)
            </p>
            <p className="text-xs text-muted mb-1.5">Con otra arma Light distinta de la que usaste; dos Handaxes valen.</p>
            {renderOffhand()}
          </div>
        )}
        <button
          onClick={() => setAttackModalState("add")}
          className="w-full mt-2 p-2 rounded-lg border border-border/50 bg-card/50 text-left"
        >
          <span className="font-heading text-muted text-xs">
            + Agregar ataque
          </span>
        </button>
        <motion.div
          key={healerKitPulseKey}
          initial={{ scale: 1.03 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.25 }}
        >
          {healerKitEditing ? (
            <CompactRow
              name="Healer's Kit"
              meta="Acción · estabiliza a una criatura Unconscious con 0 HP · usos no se recuperan con descansos"
              right={
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      updateResources({
                        healerKit: { ...healerKit, remaining: Math.max(0, healerKit.remaining - 1) },
                      })
                    }
                    disabled={healerKit.remaining <= 0}
                    className="w-6 h-6 rounded bg-background border border-border text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    -
                  </button>
                  <span className="text-xs text-muted font-numeric w-6 text-center">
                    {healerKit.remaining}
                  </span>
                  <button
                    onClick={() =>
                      updateResources({
                        healerKit: {
                          ...healerKit,
                          remaining: Math.min(healerKit.total, healerKit.remaining + 1),
                        },
                      })
                    }
                    disabled={healerKit.remaining >= healerKit.total}
                    className="w-6 h-6 rounded bg-background border border-border text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    +
                  </button>
                  <button
                    onClick={() => setHealerKitEditing(false)}
                    className="text-xs px-2 py-0.5 border border-accent text-accent rounded"
                  >
                    ✓
                  </button>
                </div>
              }
            />
          ) : (
            <CompactRow
              name="Healer's Kit"
              meta="Acción · estabiliza a una criatura Unconscious con 0 HP"
              dim={healerKit.remaining <= 0}
              right={
                <GhostChip
                  disabled={healerKit.remaining <= 0}
                  onClick={() => {
                    if (healerKitLongPress.wasLongPress()) return;
                    spendHealerKit();
                  }}
                  {...healerKitLongPress.handlers}
                >
                  usar · {healerKit.remaining}/{healerKit.total}
                </GhostChip>
              }
            />
          )}
        </motion.div>
        {getEquippedGrantedActions(character, "action").map((item) => (
          <div key={item.id} className="mt-2">
            <GrantedActionCard
              itemName={item.name}
              grantedAction={item.grantedAction!}
              onUse={() =>
                adjustGrantedActionCharges(
                  item,
                  Math.max(0, item.grantedAction!.charges!.remaining - 1)
                )
              }
              onAdjust={(remaining) => adjustGrantedActionCharges(item, remaining)}
            />
          </div>
        ))}
        {featuresAt("action").map(renderFeature)}
        <CompactRow
          name="Agarrar o empujar"
          meta="Grapple · Shove · reemplaza un ataque, el objetivo se salva"
          onClick={() => setGrappleOpen(true)}
          right={<span className="font-numeric text-accent text-sm">CD {unarmedSaveDC(character)}</span>}
        />
        <CompactRow
          conditional
          name="Acciones estándar"
          meta="Attack (Grapple · Shove) · Dash · Disengage · Dodge · Help · Hide · Influence · Ready · Search · Study · Utilize"
          onClick={() => setStandardActionsOpen("actions")}
          right={<span className="text-muted text-xs">›</span>}
        />
      </CollapsibleSection>
      </div>

      {/* Bonus Actions */}
      <CollapsibleSection title="Acciones adicionales">
        <div className="space-y-2 text-sm">
          <CompactRow
            name="Rage"
            meta={rageActive ? "Activa · gastar una Bonus Action la extiende" : "Entrar en Rage · gasta 1 uso"}
            onClick={toggleRageActive}
            right={<GhostChip solid={rageActive}>{rageActive ? "terminar" : "entrar"}</GhostChip>}
          />
          {lightAttacks.length > 0 &&
            (selectedAttack || offhandReady ? (
              <CompactRow
                dim={!offhandReady}
                name="Ataque con la otra mano"
                meta={
                  marks.lightHit
                    ? "Disponible: ya atacaste con un arma Light · tiralo en Acciones"
                    : offhandReady
                      ? `Disponible tras atacar con ${selectedAttack?.name} · tiralo en Acciones`
                      : `Requiere atacar con un arma Light (${selectedAttack?.name} no lo es)`
                }
                right={<span className="text-xs text-muted">{offhandReady ? "✓" : "—"}</span>}
              />
            ) : (
              <div>
                <p className="text-xs text-muted mb-1.5">
                  Ataque con la otra mano · tras la acción Attack con un arma Light ({lightAttacks.map((a) => a.name).join(", ")}). Sin mod de característica al daño.
                </p>
                {renderOffhand()}
              </div>
            ))}
          {hasLargeForm && (
            <CompactRow
              name="Large Form"
              dim={!largeForm.active && largeForm.remaining <= 0}
              meta={
                largeForm.active
                  ? "Activa · Large · +10 ft · Ventaja en pruebas de FUE · 10 min · terminarla no gasta acción"
                  : `Requiere espacio suficiente · ${largeForm.remaining}/${largeForm.total} por descanso largo`
              }
              right={
                <GhostChip
                  solid={largeForm.active}
                  disabled={!largeForm.active && largeForm.remaining <= 0}
                  onClick={toggleLargeForm}
                >
                  {largeForm.active ? "terminar" : "activar"}
                </GhostChip>
              }
            />
          )}
          {featuresAt("bonus").map((f) =>
            f.name === "Warrior of the Gods" ? (
              <div key={f.name}>
                {renderFeature(f)}
                <div className="flex justify-end mt-1">
                  <GhostChip disabled={!canUseWarriorDice} onClick={() => setWarriorOpen(true)}>
                    curarme · {warriorLeft}/{warriorTotal}d12
                  </GhostChip>
                </div>
              </div>
            ) : (
              renderFeature(f)
            )
          )}
          {getEquippedGrantedActions(character, "bonus").map((item) => (
            <GrantedActionCard
              key={item.id}
              itemName={item.name}
              grantedAction={item.grantedAction!}
              onUse={() =>
                adjustGrantedActionCharges(
                  item,
                  Math.max(0, item.grantedAction!.charges!.remaining - 1)
                )
              }
              onAdjust={(remaining) => adjustGrantedActionCharges(item, remaining)}
            />
          ))}
          <CompactRow
            conditional
            name="Bonus Actions estándar"
            meta="Two-Weapon Fighting"
            onClick={() => setStandardActionsOpen("bonus")}
            right={<span className="text-muted text-xs">›</span>}
          />
        </div>
      </CollapsibleSection>

      {/* Reactions */}
      <CollapsibleSection title="Reacciones">
        <div className="space-y-2 text-sm">
          {/* Stone's Endurance */}
          <motion.div
            key={stoneEndurancePulseKey}
            initial={{ scale: 1.03 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.25 }}
          >
            {stoneEnduranceEditing ? (
              <CompactRow
                name="Stone's Endurance"
                meta="Reacción · tira 1d12 + CON mod · reduce el daño entrante por ese total"
                right={
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        updateResources({
                          stoneEndurance: {
                            ...stoneEndurance,
                            remaining: Math.max(0, stoneEndurance.remaining - 1),
                          },
                        })
                      }
                      disabled={stoneEndurance.remaining <= 0}
                      className="w-6 h-6 rounded bg-background border border-border text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      -
                    </button>
                    <span className="text-xs text-muted font-numeric w-6 text-center">
                      {stoneEndurance.remaining}
                    </span>
                    <button
                      onClick={() =>
                        updateResources({
                          stoneEndurance: {
                            ...stoneEndurance,
                            remaining: Math.min(stoneEndurance.total, stoneEndurance.remaining + 1),
                          },
                        })
                      }
                      disabled={stoneEndurance.remaining >= stoneEndurance.total}
                      className="w-6 h-6 rounded bg-background border border-border text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      +
                    </button>
                    <button
                      onClick={() => setStoneEnduranceEditing(false)}
                      className="text-xs px-2 py-0.5 border border-accent text-accent rounded"
                    >
                      ✓
                    </button>
                  </div>
                }
              />
            ) : (
              <CompactRow
                name="Stone's Endurance"
                meta="Reacción · 1d12+CON reduce daño"
                dim={stoneEndurance.remaining <= 0}
                right={
                  <GhostChip
                    disabled={stoneEndurance.remaining <= 0}
                    onClick={() => {
                      if (stoneEnduranceLongPress.wasLongPress()) return;
                      spendStoneEndurance();
                    }}
                    {...stoneEnduranceLongPress.handlers}
                  >
                    usar · {stoneEndurance.remaining}/{stoneEndurance.total}
                  </GhostChip>
                }
              />
            )}
          </motion.div>

          {/* Opportunity Attack */}
          {oaWeapon && (
            <div>
              <p className="text-xs text-muted mb-1.5">
                Opportunity Attack · cuando una criatura que ves sale de tu alcance · arma cuerpo a cuerpo
              </p>
              {renderOpportunity()}
            </div>
          )}

          {getEquippedGrantedActions(character, "reaction").map((item) => (
            <GrantedActionCard
              key={item.id}
              itemName={item.name}
              grantedAction={item.grantedAction!}
              onUse={() =>
                adjustGrantedActionCharges(
                  item,
                  Math.max(0, item.grantedAction!.charges!.remaining - 1)
                )
              }
              onAdjust={(remaining) => adjustGrantedActionCharges(item, remaining)}
            />
          ))}

          {featuresAt("reaction").map(renderFeature)}

          {/* Standard reactions compact card */}
          <CompactRow
            conditional
            name="Reacciones estándar"
            meta="Opportunity Attack"
            onClick={() => setStandardActionsOpen("reactions")}
            right={<span className="text-muted text-xs">›</span>}
          />
        </div>
      </CollapsibleSection>

      {/* Passive / on-hit features: what's always working for you */}
      {(featuresAt("onHit").length > 0 || featuresAt("passive").length > 0) && (
        <CollapsibleSection title="Rasgos y dotes" count={featuresAt("onHit").length + featuresAt("passive").length}>
          <div className="space-y-2 text-sm">
            {featuresAt("onHit").length > 0 && (
              <p className="font-heading italic text-sm text-muted">Al impactar</p>
            )}
            {featuresAt("onHit").map(renderFeature)}
            {featuresAt("passive").length > 0 && (
              <p className="font-heading italic text-sm text-muted">Siempre activos</p>
            )}
            {featuresAt("passive").map(renderFeature)}
          </div>
        </CollapsibleSection>
      )}

      {/* Dice Roller */}
      <div ref={dadosSectionRef}>
      <CollapsibleSection title="Dados" forceOpenKey={dadosForceOpenKey}>
        <DiceRoller />
      </CollapsibleSection>
      </div>

      {/* Rest — the same modals as in Ajustes */}
      <CollapsibleSection title="Descanso">
        <div className="space-y-2">
          <CompactRow
            onClick={() => setRestOpen("short")}
            name={<span className="font-heading text-accent">Descanso corto</span>}
            meta="Gastar dados de golpe · Recuperar 1 Rage"
            right={null}
          />
          <CompactRow
            onClick={() => setRestOpen("long")}
            name={<span className="font-heading text-accent">Descanso largo</span>}
            meta="Recuperar HP, rage, dados de golpe"
            right={null}
          />
        </div>
      </CollapsibleSection>

      <WarriorDiceModal
        open={warriorOpen}
        onClose={() => setWarriorOpen(false)}
        remaining={warriorLeft}
        total={warriorTotal}
        onSpend={spendWarriorDice}
      />

      <RestModals open={restOpen} onClose={() => setRestOpen(null)} />

      <TableMode
        open={tableModeOpen}
        onClose={() => setTableModeOpen(false)}
        round={round}
        onRoundChange={changeRound}
        turnUsed={turnUsed}
        onToggleTurnUsed={toggleTurnUsed}
        onOpenHp={() => setHpModalOpen(true)}
        rage={{
          slots,
          active: rageActive,
          onToggleSlot: toggleRageSlot,
          onToggleActive: toggleRageActive,
        }}
        rageDamage={rageDamage}
        displayAc={displayAc}
        effectiveSpeed={effectiveSpeed}
        isDying={isDying}
        rageRounds={rageActive && rageStart > 0 && round >= rageStart ? round - rageStart + 1 : 0}
        attacks={attacks.map(renderAttackRow)}
        activeEffects={activeEffects}
        offhand={renderOffhand()}
        turnGuide={
          <TurnGuide
            round={round}
            onAction={onTurnAction}
            state={{
              canReckless: hasRecklessAttack,
              recklessActive: combat.recklessActive,
              attacks: marks.attacks,
              forcedSaves: marks.forcedSaves,
              attacksPerAction,
              lightHit: marks.lightHit,
              hasOffhand: lightAttacks.length > 0,
              used: turnUsed,
              rageActive,
              rageUsesLeft: slots.filter(Boolean).length,
              rageExtended,
              largeFormReady: hasLargeForm && !largeForm.active && largeForm.remaining > 0,
              bonusFeatures: featuresAt("bonus")
                .map((f) => f.name)
                .filter((n) => n !== "Warrior of the Gods" || canUseWarriorDice),
              speed: effectiveSpeed,
            }}
          />
        }
        reckless={
          hasRecklessAttack
            ? { active: combat.recklessActive, onToggle: () => updateCombat({ recklessActive: !combat.recklessActive }) }
            : undefined
        }
      />

      {/* HP Modal */}
      <HpModal
        open={hpModalOpen}
        onClose={() => setHpModalOpen(false)}
        currentHp={combat.currentHp}
        maxHp={combat.maxHp}
        tempHp={combat.tempHp}
        onApply={(hp, temp) =>
          updateCombat({ currentHp: hp, tempHp: temp })
        }
      />

      {/* Condition Selection Modal */}
      <Modal
        open={conditionModalOpen}
        onClose={() => {
          setConditionModalOpen(false);
          setConditionFilter("");
        }}
        title="Agregar condición"
      >
        <input
          type="text"
          value={conditionFilter}
          onChange={(e) => setConditionFilter(e.target.value)}
          placeholder="Buscar condición..."
          className="w-full bg-background border border-border rounded-lg p-2 mb-3 text-sm text-foreground"
          autoFocus
        />
        <div className="space-y-4">
          {CONDITION_GROUPS.map((group) => {
            const matches = group.conditions.filter((name) =>
              name.toLowerCase().includes(conditionFilter.trim().toLowerCase())
            );
            if (matches.length === 0) return null;
            return (
              <div key={group.name}>
                <p className="font-heading italic text-sm text-muted mb-1.5">
                  {group.name}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {matches.map((name) => {
                    const c = CONDITIONS.find((cond) => cond.name === name);
                    if (!c) return null;
                    return (
                      <button
                        key={c.name}
                        onClick={() => addCondition(c.name)}
                        disabled={combat.conditions.includes(c.name)}
                        className={`p-2 rounded-lg border text-left text-sm ${
                          combat.conditions.includes(c.name)
                            ? "border-border bg-card/50 text-muted opacity-50"
                            : "border-border bg-card text-foreground hover:border-accent"
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* Temp HP Input Modal */}
      <Modal
        open={tempHpInput}
        onClose={() => setTempHpInput(false)}
        title="Temp HP"
      >
        <div className="space-y-3">
          <input
            ref={tempHpInputRef}
            type="number"
            inputMode="numeric"
            defaultValue={combat.tempHp}
            className="w-full bg-background border border-border rounded-lg p-3 text-center text-2xl font-numeric text-foreground"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") applyTempHp();
            }}
          />
          <p className="text-xs text-muted text-center">
            Los Temp HP no se acumulan — se usa el valor más alto
          </p>
          <button
            onClick={applyTempHp}
            className="w-full py-3 btn-primary rounded-lg font-heading active:scale-95 transition-transform"
          >
            Aplicar
          </button>
        </div>
      </Modal>

      {/* AC Temp Modifier Modal */}
      <Modal
        open={acModalOpen}
        onClose={() => setAcModalOpen(false)}
        title="Modificador temporal de AC"
      >
        <div className="space-y-3">
          <p className="text-xs text-muted text-center">
            AC base: {combat.armorClass} · Temporal: {formatModifier(tempAcMod)} · Total: {displayAc}
          </p>
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => setTempAcMod((p) => p - 1)}
              className="w-12 h-12 rounded-full bg-card border border-border text-xl font-heading text-foreground active:scale-95 transition-transform"
            >
              -
            </button>
            <span className="font-numeric text-3xl text-accent w-16 text-center">
              {formatModifier(tempAcMod)}
            </span>
            <button
              onClick={() => setTempAcMod((p) => p + 1)}
              className="w-12 h-12 rounded-full bg-card border border-border text-xl font-heading text-foreground active:scale-95 transition-transform"
            >
              +
            </button>
          </div>
          <button
            onClick={() => {
              setTempAcMod(0);
              setAcModalOpen(false);
            }}
            className="w-full py-2 text-sm text-muted border border-border rounded-lg"
          >
            Resetear a 0
          </button>
        </div>
      </Modal>

      <GrappleModal
        open={grappleOpen}
        onClose={() => setGrappleOpen(false)}
        onResolved={() => round > 0 && countAttack(false, true)}
      />

      <StandardActionsModal
        open={standardActionsOpen !== null}
        onClose={() => setStandardActionsOpen(null)}
        filter={standardActionsOpen ?? "actions"}
      />

      <AttackFormModal
        open={attackModalState !== null}
        onClose={() => setAttackModalState(null)}
        onSave={(attack) => {
          if (attackModalState && attackModalState !== "add") {
            updateAttack(attack.id, attack);
          } else {
            addAttack(attack);
          }
        }}
        existingAttack={
          attackModalState && attackModalState !== "add"
            ? attackModalState
            : undefined
        }
      />
    </div>
  );
}
