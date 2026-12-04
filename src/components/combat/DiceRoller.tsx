"use client";

import { useState, useSyncExternalStore } from "react";
import { Vibrate } from "lucide-react";
import { useShake } from "@/hooks/useShake";

const SHAKE_KEY = "mavok_shake_roll";
import { motion } from "framer-motion";
import { formatRollExpression, isD20Crit, isD20Fumble, type DiceRoll } from "@/lib/dice";
import { rollDiceMode } from "@/lib/rollWithMode";
import { useThemeContext } from "@/lib/context";
import { toast } from "sonner";
import { haptics, tapHaptic } from "@/lib/haptics";
import {
  getRollStatsSnapshot,
  parseRollStats,
  resetRollStats,
  restoreRollStats,
  subscribeRollStats,
} from "@/lib/rollStats";

const QUICK_DICE = ["1d4", "1d6", "1d8", "1d10", "1d12", "1d20"];
const HISTORY_KEY = "mavok_roll_history";

function loadHistory(): DiceRoll[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function DiceRoller() {
  const { diceRollMode } = useThemeContext();
  // Only mounted client-side after the character loads, so localStorage is available.
  const [history, setHistory] = useState<DiceRoll[]>(loadHistory);
  const [custom, setCustom] = useState("");
  const [shakeOn, setShakeOn] = useState(() => localStorage.getItem(SHAKE_KEY) === "1");
  const stats = parseRollStats(
    useSyncExternalStore(subscribeRollStats, getRollStatsSnapshot, () => null)
  );

  async function roll(expression: string) {
    try {
      const { roll: result, usedFallback } = await rollDiceMode(
        expression,
        diceRollMode
      );
      if (usedFallback) {
        toast("Dados 3D no disponible, usando texto");
      }
      setHistory((prev) => {
        const next = [result, ...prev].slice(0, 5);
        try {
          localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        } catch {
          // storage full: history is a convenience, the roll still shows
        }
        return next;
      });
      if (isD20Crit(result)) haptics.crit();
      else if (isD20Fumble(result)) haptics.fumble();
    } catch {
      // invalid expression, ignore
    }
  }

  // Shaking repeats the last roll (a d20 if there's none yet).
  const shakeExpression = history[0]?.expression ?? "1d20";
  useShake(() => roll(shakeExpression), shakeOn);

  function toggleShake() {
    const next = !shakeOn;
    setShakeOn(next);
    try {
      if (next) localStorage.setItem(SHAKE_KEY, "1");
      else localStorage.removeItem(SHAKE_KEY);
    } catch {
      // storage full: stays on for this session
    }
    // iOS: this tap is the gesture that grants motion access.
    (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission?.().catch(() => {});
  }

  function handleCustomRoll() {
    if (custom.trim()) {
      roll(custom.trim());
      setCustom("");
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {QUICK_DICE.map((d) => (
          <button
            key={d}
            ref={tapHaptic}
            onClick={() => roll(d)}
            className="px-3 py-2 bg-card border border-border rounded-lg text-sm font-numeric text-accent active:scale-95 transition-transform"
          >
            {d}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCustomRoll()}
          placeholder="2d6+5"
          className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground"
        />
        <button
          ref={tapHaptic}
          onClick={handleCustomRoll}
          className="px-4 py-2 btn-primary rounded-lg text-sm font-heading active:scale-95 transition-transform"
        >
          Tirar
        </button>
      </div>

      <button
        type="button"
        aria-pressed={shakeOn}
        onClick={toggleShake}
        className={`flex items-center gap-2 text-sm ${shakeOn ? "text-accent" : "text-muted"}`}
      >
        <Vibrate size={16} strokeWidth={1.75} />
        {shakeOn ? `Agitá el teléfono para tirar ${formatRollExpression(shakeExpression)}` : "Agitar para tirar"}
      </button>

      {history.length > 0 && (
        <div className="space-y-1">
          {history.map((r, i) => {
            const crit = isD20Crit(r);
            const fumble = isD20Fumble(r);
            const animateFlash = i === 0 && (crit || fumble);
            return (
              <motion.div
                key={r.timestamp}
                initial={
                  animateFlash
                    ? crit
                      ? { scale: 1.15, boxShadow: "0 0 0 4px rgba(234,179,8,0.5)" }
                      : { scale: 1.15, boxShadow: "0 0 0 4px rgba(220,38,38,0.5)" }
                    : { scale: 1, boxShadow: "0 0 0 0 rgba(0,0,0,0)" }
                }
                animate={{ scale: 1, boxShadow: "0 0 0 0 rgba(0,0,0,0)" }}
                transition={{ duration: 0.4 }}
                className={`flex items-center justify-between text-sm py-1 ${
                  i === 0 ? "text-foreground" : "text-muted"
                }`}
              >
                <span>
                  {formatRollExpression(r.expression)}: [{r.rolls.join(", ")}]
                  {r.modifier !== 0 &&
                    ` ${r.modifier >= 0 ? "+" : ""}${r.modifier}`}
                </span>
                <span className="flex items-center gap-2">
                  <span className={`font-numeric ${i === 0 ? "text-accent" : ""}`}>
                    = {r.total}
                  </span>
                  {crit && (
                    <span className="text-success font-heading text-xs">¡CRIT!</span>
                  )}
                  {fumble && (
                    <span className="text-danger font-heading text-xs">Pifia</span>
                  )}
                </span>
              </motion.div>
            );
          })}
        </div>
      )}

      {stats && stats.d20 > 0 && (
        <div className="border-t border-border pt-2 space-y-1">
          <div className="flex items-baseline justify-between">
            <span className="font-heading italic text-sm text-muted">
              Tiradas de d20 desde el {new Date(stats.since).toLocaleDateString("es")}
            </span>
            <button
              type="button"
              onClick={() => {
                const prev = getRollStatsSnapshot();
                resetRollStats();
                toast("Estadísticas reiniciadas", {
                  action: {
                    label: "Deshacer",
                    onClick: () => restoreRollStats(prev),
                  },
                });
              }}
              className="text-xs text-muted underline underline-offset-2"
            >
              Reiniciar
            </button>
          </div>
          <dl className="grid grid-cols-4 gap-2 text-center">
            {[
              ["Tiradas", stats.d20],
              ["Promedio", (stats.sum / stats.d20).toFixed(1)],
              ["Nat 20", stats.nat20],
              ["Nat 1", stats.nat1],
            ].map(([label, value]) => (
              <div key={label} className="stone-card rounded-lg py-1.5">
                <dd className="font-numeric text-lg text-accent leading-tight">{value}</dd>
                <dt className="text-xs text-muted">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
