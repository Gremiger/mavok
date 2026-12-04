"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { keptD20, type DiceRoll } from "@/lib/dice";
import { formatModifier } from "@/lib/utils";
import { useEffects } from "@/components/effects/EffectsProvider";

export interface CheckPart {
  label: string;
  value: number;
}

export interface DramaticCheckData {
  label: string;
  dc: number;
  roll: DiceRoll;
  parts: CheckPart[];
}

/** Known bonuses, plus "Otros" for whatever else is in the roll's modifier, so the list adds up. */
export function withRemainder(modifier: number, known: CheckPart[]): CheckPart[] {
  const parts = known.filter((p) => p.value !== 0);
  const rest = modifier - parts.reduce((sum, p) => sum + p.value, 0);
  return rest !== 0 ? [...parts, { label: "Otros", value: rest }] : parts;
}

/**
 * A check against a DC, staged: the d20 lands, each bonus adds on, then the
 * verdict. XPHB: a natural 20/1 is only automatic on attack rolls, so here the
 * total vs. the DC decides and the natural roll is just flavour.
 */
export function DramaticCheck({ check, onClose }: { check: DramaticCheckData | null; onClose: () => void }) {
  const { flashy } = useEffects();

  useEffect(() => {
    if (!check) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [check, onClose]);

  if (!check) return null;
  const { roll, dc, parts, label } = check;
  const d20 = keptD20(roll) ?? roll.rolls[0];
  const success = roll.total >= dc;
  const step = flashy ? 0.45 : 0;
  const at = (i: number) => (flashy ? { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.3 + i * step } } : {});
  const verdictAt = 0.3 + (parts.length + 1) * step;

  // Portalled: the Ficha sits under a transformed tab container that re-anchors position:fixed.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${label} contra CD ${dc}: ${success ? "éxito" : "fallo"} con ${roll.total}`}
      onClick={onClose}
      className="fixed inset-0 flex flex-col items-center justify-center gap-3 bg-background/92 backdrop-blur-sm px-6 text-center"
      style={{ zIndex: 96 }}
    >
      <p className="font-heading italic text-lg text-muted">
        {label} · CD <span className="font-numeric not-italic">{dc}</span>
      </p>

      <motion.div
        initial={flashy ? { scale: 2.2, rotate: -20, opacity: 0 } : false}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className={`font-numeric font-black text-[7rem] leading-none ${d20 === 20 ? "text-accent" : d20 === 1 ? "text-danger" : "text-foreground"}`}
      >
        {d20}
      </motion.div>
      {roll.rolls.length > 1 && (
        <p className="text-sm text-muted font-numeric">[{roll.rolls.join(", ")}]</p>
      )}
      {(d20 === 20 || d20 === 1) && (
        <p className={`font-heading italic ${d20 === 20 ? "text-accent" : "text-danger"}`}>
          {d20 === 20 ? "¡20 natural!" : "1 natural…"}
        </p>
      )}

      <ul className="space-y-1 min-h-6">
        {parts.map((p, i) => (
          <motion.li key={p.label} {...at(i)} className="text-lg">
            <span className="font-numeric text-accent">{formatModifier(p.value)}</span>{" "}
            <span className="text-muted">{p.label}</span>
          </motion.li>
        ))}
      </ul>

      <motion.p {...at(parts.length)} className="font-numeric font-black text-5xl">
        = {roll.total}
      </motion.p>

      <motion.div
        initial={flashy ? { scale: 2.6, rotate: -14, opacity: 0 } : false}
        animate={{ scale: 1, rotate: -6, opacity: 1 }}
        transition={{ delay: verdictAt, type: "spring", stiffness: 380, damping: 16 }}
        className={`mt-2 px-6 py-2 border-4 rounded-lg font-heading text-5xl tracking-widest ${
          success ? "border-accent text-accent" : "border-danger text-danger"
        }`}
      >
        {success ? "ÉXITO" : "FALLO"}
      </motion.div>

      <p className="mt-6 text-sm text-muted">Tocá para cerrar</p>
    </div>,
    document.body
  );
}
