"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X, Flame, Minus, Swords } from "lucide-react";
import { RollEdgeToggle } from "@/components/ui/RollEdgeToggle";
import { useCharacterContext } from "@/lib/context";
import { DeathSaves } from "@/components/combat/DeathSaves";
import { RageEffects, type RageClusterProps } from "@/components/combat/RageCluster";
import { hpFraction } from "@/lib/hpBar";
import { haptics, tapHaptic } from "@/lib/haptics";
import { exhaustionPenalty } from "@/lib/exhaustion";
import { TURN_ITEMS, type TurnItem } from "@/hooks/useCombatRound";

const TURN_LABELS: Record<TurnItem, string> = {
  action: "Acción",
  bonus: "Adicional",
  reaction: "Reacción",
  move: "Movimiento",
};

/**
 * Full-screen, large-type view for a phone lying on the table: HP, AC, Rage and
 * the round, readable at arm's length. Keeps the screen awake while open.
 */
export function TableMode({
  open,
  onClose,
  round,
  onRoundChange,
  turnUsed,
  onToggleTurnUsed,
  onOpenHp,
  rage,
  rageDamage,
  displayAc,
  effectiveSpeed,
  isDying,
  rageRounds,
  attacks,
  attacksThisTurn,
  attacksPerAction,
  rageExtended,
  activeEffects,
  offhand,
  reckless,
}: {
  open: boolean;
  onClose: () => void;
  round: number;
  onRoundChange: (round: number) => void;
  turnUsed: TurnItem[];
  onToggleTurnUsed: (item: TurnItem) => void;
  onOpenHp: () => void;
  rage: RageClusterProps;
  rageDamage: number;
  displayAc: number;
  effectiveSpeed: number;
  isDying: boolean;
  /** Rounds the current Rage has lasted (0 = not counted). */
  rageRounds: number;
  /** The attack rows, already wired by CombatTab (Hit/Dmg roll from here too). */
  attacks: ReactNode;
  /** Hit rolls made this turn, against what one Attack action allows (2 with Extra Attack). */
  attacksThisTurn: number;
  attacksPerAction: number;
  /** Whether this turn already extends the Rage (attack, Bonus Action, or the turn it began). */
  rageExtended: boolean;
  /** "Activo ahora" lines from CombatTab: what Rage, Reckless and features give right now. */
  activeEffects: string[];
  /** The Light weapon's Bonus Action attack row, or null without Light weapons. */
  offhand: ReactNode;
  reckless?: { active: boolean; onToggle: () => void };
}) {
  const { character, updateCombat } = useCharacterContext();

  // Screen Wake Lock: the OS drops it whenever the page is hidden, so re-take it on return.
  useEffect(() => {
    if (!open || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let closed = false;
    const acquire = () =>
      navigator.wakeLock
        .request("screen")
        .then((l) => {
          if (closed) l.release().catch(() => {});
          else lock = l;
        })
        .catch(() => {}); // denied / low battery: the view works, the screen may just sleep
    acquire();
    const onVisible = () => {
      if (document.visibilityState === "visible") acquire();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release().catch(() => {});
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !character) return null;
  const { combat, meta } = character;

  // Portalled to <body>: inside the tabs it sat under a transformed, x-draggable
  // container, which re-anchors position:fixed and turned vertical scrolls into
  // sideways drags of the whole page.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Modo mesa"
      className="fixed inset-0 bg-background overflow-y-auto overscroll-contain touch-pan-y landscape:overflow-hidden"
      style={{ zIndex: 90 }}
    >
      {/* Landscape (phone lying sideways): two columns that scroll on their own. */}
      <div className="mx-auto max-w-md min-h-dvh flex flex-col gap-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] landscape:max-w-5xl landscape:h-dvh landscape:min-h-0 landscape:grid landscape:grid-cols-2 landscape:grid-rows-[auto_1fr] landscape:gap-x-6 landscape:pb-0">
        <div className="flex items-center justify-between landscape:col-span-2">
          <span className="font-heading italic text-muted">Modo mesa · {meta.name}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Salir del modo mesa"
            className="w-11 h-11 -mr-2 flex items-center justify-center rounded-lg text-muted"
          >
            <X size={22} strokeWidth={1.5} />
          </button>
        </div>

<div className="flex flex-col gap-4 landscape:min-h-0 landscape:overflow-y-auto landscape:pb-6">
        {/* Round */}
        <section className="stone-card rounded-2xl p-3 flex items-center gap-3">
          {round > 0 ? (
            <>
              <div className="flex-1">
                <span className="block font-heading italic text-sm text-muted">Ronda</span>
                <span className="block font-numeric font-black text-5xl leading-none">{round}</span>
              </div>
              <button
                type="button"
                aria-label="Ronda anterior"
                onClick={() => onRoundChange(round - 1)}
                className="w-14 h-14 rounded-xl border border-border text-muted flex items-center justify-center"
              >
                <Minus size={22} />
              </button>
              <button
                type="button"
                ref={tapHaptic}
                onClick={() => onRoundChange(round + 1)}
                className="h-14 px-5 rounded-xl btn-primary font-heading text-lg active:scale-95 transition-transform"
              >
                Siguiente
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onRoundChange(1)}
              className="w-full h-14 rounded-xl btn-primary font-heading text-lg"
            >
              Empezar combate
            </button>
          )}
        </section>

        {/* This turn: tap what you've spent; "Siguiente" clears it */}
        {round > 0 && (
          <section className="grid grid-cols-4 gap-2" role="group" aria-label="Este turno">
            {TURN_ITEMS.map((item) => {
              const spent = turnUsed.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={spent}
                  onClick={() => onToggleTurnUsed(item)}
                  className={`rounded-xl h-16 px-1 flex flex-col items-center justify-center leading-tight border transition-colors ${
                    spent ? "border-border text-muted line-through bg-surface-lo" : "border-accent text-foreground"
                  }`}
                >
                  <span className="font-heading text-base">{TURN_LABELS[item]}</span>
                  {item === "move" && <span className="font-numeric text-xs">{effectiveSpeed} ft</span>}
                </button>
              );
            })}
          </section>
        )}

        {round > 0 && (
          <p className={`text-center font-heading text-lg ${attacksThisTurn >= attacksPerAction ? "text-muted" : "text-foreground"}`}>
            Ataques de la acción Attack · <span className="font-numeric">{attacksThisTurn}/{attacksPerAction}</span>
          </p>
        )}

        {/* HP */}
        {isDying ? (
          <section className="stone-card rounded-2xl p-4">
            <DeathSaves
              successes={combat.deathSaves.successes}
              failures={combat.deathSaves.failures}
              onChange={(s, f) => updateCombat({ deathSaves: { successes: s, failures: f } })}
              onRegainConsciousness={() =>
                updateCombat({ currentHp: 1, deathSaves: { successes: 0, failures: 0 } })
              }
            />
          </section>
        ) : (
          <button
            type="button"
            onClick={onOpenHp}
            className={`${rage.active ? "stone-card-raging" : "stone-card"} rounded-2xl p-4 text-left active:scale-[0.98] transition-transform`}
          >
            <span className="block font-heading italic text-muted">Puntos de golpe · tocá para cambiar</span>
            <span className="block font-numeric font-black text-[6rem] landscape:text-[4.5rem] leading-[0.9] tracking-tight">
              {combat.currentHp}
              <span className="text-4xl font-semibold text-muted"> / {combat.maxHp}</span>
            </span>
            {combat.tempHp > 0 && (
              <span className="block font-numeric text-2xl text-accent">+{combat.tempHp} temporales</span>
            )}
            <span className="hp-bar mt-3 block" aria-hidden="true">
              <span className="hp-fill" style={{ width: `${hpFraction(combat.currentHp, combat.maxHp) * 100}%` }} />
            </span>
          </button>
        )}

        {/* AC / speed / rage damage */}
        <section className="grid grid-cols-3 gap-3 text-center">
          {[
            ["CA", displayAc],
            ["Velocidad", `${effectiveSpeed} ft`],
            ["Daño Rage", `+${rageDamage}`],
          ].map(([label, value]) => (
            <div key={label} className="stone-card rounded-2xl py-3">
              <span className="block font-numeric font-black text-4xl leading-none">{value}</span>
              <span className="block font-heading italic text-sm text-muted mt-1">{label}</span>
            </div>
          ))}
        </section>

        {/* Rage */}
        <section className="stone-card rounded-2xl p-3 space-y-3">
          <button
            type="button"
            aria-pressed={rage.active}
            onClick={() => {
              if (!rage.active) {
                haptics.rage();
                // Entering Rage costs the Bonus Action (XPHB).
                if (round > 0 && !turnUsed.includes("bonus")) onToggleTurnUsed("bonus");
              }
              rage.onToggleActive();
            }}
            disabled={!rage.active && !rage.slots.some(Boolean)}
            className={`w-full h-16 rounded-xl flex items-center justify-center gap-2 font-heading text-2xl transition-colors disabled:opacity-40 ${
              rage.active ? "bg-cord text-background" : "border border-border text-foreground"
            }`}
          >
            <Flame size={24} strokeWidth={1.75} />
            {rage.active ? "En Rage" : rage.slots.some(Boolean) ? "Activar Rage" : "Sin usos de Rage"}
          </button>
          <p className="text-center font-heading italic text-sm text-muted">
            Usos de Rage · {rage.slots.filter(Boolean).length}/{rage.slots.length}
          </p>
          <div className="flex flex-wrap justify-center gap-3" role="group" aria-label="Usos de Rage">
            {rage.slots.map((available, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Uso de Rage ${i + 1}: ${available ? "disponible" : "gastado"}`}
                aria-pressed={available}
                onClick={() => rage.onToggleSlot(i)}
                className={`w-12 h-12 rounded-full border-2 border-cord ${available ? "bg-cord" : ""}`}
              />
            ))}
          </div>
          {rageRounds > 0 && (
            <p className={`text-center font-heading text-lg ${rageRounds > 100 ? "text-danger" : ""}`}>
              {rageRounds > 100
                ? "La Rage ya pasó los 10 minutos: termina"
                : `Ronda ${rageRounds} de Rage · máx. 100 (10 min)`}
            </p>
          )}
          {rage.active && round > 0 && (
            <p className={`text-center font-heading text-lg ${rageExtended ? "text-success" : "text-danger"}`}>
              {rageExtended ? "Rage extendida este turno ✓" : "Sin extender: atacá, forzá una salvación o usá una Bonus Action"}
            </p>
          )}
          {rage.active && (
            <RageEffects rageDamage={rageDamage} className="pt-3 border-t border-cord/30 text-base text-center" />
          )}
        </section>

        </div>

        <div className="flex flex-col gap-4 landscape:min-h-0 landscape:overflow-y-auto landscape:pb-6">
        {/* Attacks */}
        <section className="space-y-3" aria-label="Ataques">
          {reckless && (
            <button
              type="button"
              aria-pressed={reckless.active}
              onClick={reckless.onToggle}
              className={`w-full h-14 rounded-xl flex items-center justify-center gap-2 font-heading text-xl transition-colors ${
                reckless.active ? "bg-danger text-background" : "border border-border text-foreground"
              }`}
            >
              <Swords size={22} strokeWidth={1.75} />
              {reckless.active ? "Reckless · te atacan con ventaja" : "Reckless Attack"}
            </button>
          )}
          <RollEdgeToggle conditions={combat.conditions} />
          {activeEffects.length > 0 && (
            <div className="stone-card rounded-2xl p-3 text-base leading-snug space-y-1">
              <p className="font-heading italic text-sm text-muted">Activo ahora · se aplica solo</p>
              {activeEffects.map((e) => (
                <p key={e}>{e}</p>
              ))}
            </div>
          )}
          <div>{attacks}</div>
          {offhand && (
            <div>
              <p className="font-heading text-lg text-accent mb-1.5">Otra mano · Bonus Action, tras atacar con un arma Light</p>
              {offhand}
            </div>
          )}
        </section>

        {/* Conditions */}
        {(combat.conditions.length > 0 || combat.exhaustionLevel > 0 || meta.inspiration) && (
          <section className="stone-card rounded-2xl p-3 text-xl leading-relaxed">
            {combat.conditions.length > 0 && <p>{combat.conditions.join(" · ")}</p>}
            {combat.exhaustionLevel > 0 && (
              <p className="text-danger">Exhaustion {combat.exhaustionLevel} ({exhaustionPenalty(combat.exhaustionLevel)} a tiradas de d20)</p>
            )}
            {meta.inspiration && <p className="text-accent">Heroic Inspiration disponible</p>}
          </section>
        )}
        </div>
      </div>
    </div>,
    document.body
  );
}
