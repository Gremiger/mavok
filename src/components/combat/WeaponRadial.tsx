"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { Sword, Target, Hammer, Swords } from "lucide-react";
import type { Attack } from "@/lib/types";
import { radialIndex, radialPosition } from "@/lib/radial";
import { useEffects } from "@/components/effects/EffectsProvider";

const DAMAGE_TYPE_ICONS: Record<string, typeof Sword> = {
  Slashing: Sword,
  Piercing: Target,
  Bludgeoning: Hammer,
};
function WeaponIcon({ attack, size }: { attack: Attack; size: number }) {
  const Icon = DAMAGE_TYPE_ICONS[attack.damageType] ?? Swords;
  return <Icon size={size} strokeWidth={1.5} />;
}

const DEAD_ZONE = 50; // px from the wheel's centre where releasing picks nothing
const DRAG_PX = 12; // movement that turns a press into a press-slide-release pick

/**
 * Only the chosen weapon (its AttackRow comes in as children) behind a weapon
 * icon; the icon opens a wheel with every weapon. Tap a slot, or hold the icon,
 * slide toward a weapon and let go.
 */
export function WeaponRadial({
  attacks,
  selectedId,
  onSelect,
  children,
}: {
  attacks: Attack[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  children: ReactNode;
}) {
  const { flashy } = useEffects();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  const iconRef = useRef<HTMLButtonElement>(null);
  const selected = attacks.find((a) => a.id === selectedId) ?? attacks[0];
  const n = attacks.length;
  const radius = n <= 6 ? 120 : 140;

  // The page swipes between tabs on drag (a native listener up the tree), so the
  // press is handled natively and stopped here; React's onPointerDown, delegated
  // at the root, would never see it.
  useEffect(() => {
    const el = iconRef.current;
    const start = (e: PointerEvent) => {
      e.stopPropagation();
      drag.current = { x: e.clientX, y: e.clientY, moved: false };
      setDragging(true);
      setOpen(true);
    };
    el?.addEventListener("pointerdown", start);
    return () => el?.removeEventListener("pointerdown", start);
  }, []);

  useEffect(() => {
    if (!open) return;
    const centre = () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > DRAG_PX) d.moved = true;
      const c = centre();
      setHover(radialIndex(e.clientX - c.x, e.clientY - c.y, n, DEAD_ZONE));
    };
    const onUp = (e: PointerEvent) => {
      const d = drag.current;
      drag.current = null;
      setDragging(false);
      if (!d?.moved) return; // a plain tap leaves the wheel open to tap a slot
      const c = centre();
      const i = radialIndex(e.clientX - c.x, e.clientY - c.y, n, DEAD_ZONE);
      if (i !== null) onSelect(attacks[i].id);
      setOpen(false);
      setHover(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, n, attacks, onSelect]);

  function pick(id: string) {
    onSelect(id);
    setOpen(false);
    setHover(null);
  }

  const focus = hover !== null ? attacks[hover] : selected;

  return (
    <div className="mb-2">
      <div className="flex items-start gap-2">
        <button
          ref={iconRef}
          type="button"
          aria-label={`Cambiar arma (ahora: ${selected.name})`}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="mt-1 w-12 h-12 shrink-0 rounded-full stone-card border border-accent/70 flex items-center justify-center text-accent touch-none select-none active:scale-95 transition-transform"
        >
          <WeaponIcon attack={selected} size={24} />
        </button>
        <div className="flex-1 min-w-0">{children}</div>
      </div>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Elegir arma"
            // Close on a release over the backdrop itself, not on click: the tap that
            // opened the wheel ends with a click that lands here. The press that
            // opened it (drag.current) is still being handled, so it's skipped too.
            onPointerUp={(e) => {
              if (e.target === e.currentTarget && !drag.current) setOpen(false);
            }}
            className="fixed inset-0 bg-background/85 backdrop-blur-sm touch-none select-none"
            style={{ zIndex: 80 }}
          >
            <div className="absolute left-1/2 top-1/2">
              {/* centre: what you'd pick */}
              <div className="absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border border-border flex flex-col items-center justify-center text-center px-2">
                <span className="font-heading text-sm leading-tight text-foreground line-clamp-2">{focus.name}</span>
                <span className="text-[0.65rem] italic text-muted mt-1">
                  {dragging ? "soltá para elegir" : "tocá un arma"}
                </span>
              </div>
              {attacks.map((a, i) => {
                const { x, y } = radialPosition(i, n, radius);
                const active = hover === i;
                const current = a.id === selected.id;
                return (
                  <motion.button
                    key={a.id}
                    type="button"
                    aria-label={a.name}
                    aria-current={current || undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      pick(a.id);
                    }}
                    initial={flashy ? { x: 0, y: 0, scale: 0.3, opacity: 0 } : false}
                    animate={{ x, y, scale: active ? 1.15 : 1, opacity: 1 }}
                    transition={flashy ? { type: "spring", stiffness: 320, damping: 24, delay: i * 0.025 } : { duration: 0 }}
                    className="absolute -ml-9 -mt-9 w-[4.5rem] flex flex-col items-center gap-1"
                  >
                    <span
                      className={`w-[4.5rem] h-[4.5rem] rounded-full flex items-center justify-center border-2 transition-colors ${
                        active ? "border-accent bg-accent/25 text-accent" : current ? "border-accent/70 bg-card text-accent" : "border-border bg-card text-foreground"
                      }`}
                    >
                      <WeaponIcon attack={a} size={28} />
                    </span>
                    <span className="text-xs leading-tight text-center text-foreground line-clamp-2 w-24">{a.name}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
