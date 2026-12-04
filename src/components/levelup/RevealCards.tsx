"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { useEffects } from "@/components/effects/EffectsProvider";

export interface RevealItem {
  key: string;
  title: string;
  subtitle?: string;
  text: string;
}

/**
 * New features dealt face down, like opening a pack: tap each to flip it.
 * `onDone` only becomes available once every card is face up.
 */
export function RevealCards({ items, onDone }: { items: RevealItem[]; onDone: () => void }) {
  const { flashy } = useEffects();
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const allUp = revealed.size >= items.length;

  function reveal(key: string) {
    if (revealed.has(key)) return;
    setRevealed((prev) => new Set(prev).add(key));
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted font-heading italic">
        {allUp ? "Nuevos rasgos" : `Tocá cada carta para revelarla · ${revealed.size}/${items.length}`}
      </p>
      {items.map((it, i) => {
        const up = revealed.has(it.key);
        return (
          <motion.button
            key={it.key}
            type="button"
            onClick={() => reveal(it.key)}
            aria-label={up ? it.title : `Carta ${i + 1} boca abajo`}
            initial={flashy ? { y: 40, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: i * 0.08 }}
            className="grid w-full text-left [perspective:900px]"
          >
            <motion.div
              animate={{ rotateY: up ? 0 : 180 }}
              initial={false}
              transition={flashy ? { duration: 0.45, ease: "easeOut" } : { duration: 0 }}
              className="grid [grid-area:1/1] [transform-style:preserve-3d]"
            >
              {/* Face */}
              <div className="[grid-area:1/1] [backface-visibility:hidden] rounded-lg border border-accent/60 bg-card p-3">
                <span className="font-heading text-accent">{it.title}</span>
                {it.subtitle && <span className="text-xs text-muted ml-2">({it.subtitle})</span>}
                <p className="text-xs text-foreground/80 mt-1">{it.text}</p>
              </div>
              {/* Back */}
              <div className="[grid-area:1/1] [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-lg border-2 border-cord/70 stone-card-raging flex items-center justify-center gap-2 min-h-20 text-cord">
                <Flame size={22} strokeWidth={1.5} />
                <span className="font-heading italic">Nivel nuevo</span>
              </div>
            </motion.div>
          </motion.button>
        );
      })}
      <button
        onClick={allUp ? onDone : () => setRevealed(new Set(items.map((x) => x.key)))}
        className="w-full py-3 btn-primary rounded-lg font-heading active:scale-95 transition-transform"
      >
        {allUp ? "Continuar" : "Revelar todas"}
      </button>
    </div>
  );
}
