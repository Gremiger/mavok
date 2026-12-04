"use client";

import { useEffect, useRef } from "react";
import { Sword, Shield, Gem, FlaskConical } from "lucide-react";
import type { InventoryItem } from "@/lib/types";
import { RARITY_LABEL, type Rarity } from "@/lib/rarity";
import { formatModifier } from "@/lib/utils";

const RARITY_STYLE: Record<Rarity, { color: string; holo: number }> = {
  common: { color: "#9a958c", holo: 0.08 },
  uncommon: { color: "#4fa36b", holo: 0.14 },
  rare: { color: "#4a86d4", holo: 0.22 },
  "very rare": { color: "#9a5bd6", holo: 0.3 },
  legendary: { color: "#e0a53a", holo: 0.42 },
  artifact: { color: "#d4473b", holo: 0.55 },
};

const ICONS = { weapon: Sword, armor: Shield, consumable: FlaskConical, gear: Gem, personal: Gem };

/** iOS asks before sharing motion sensors; must run inside the tap that opens the card. */
export function requestTiltPermission() {
  const DOE = (globalThis as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } })
    .DeviceOrientationEvent;
  DOE?.requestPermission?.().catch(() => {});
}

/**
 * A magic item as a collectible card: border by rarity, holographic sheen that
 * follows the phone's tilt (or the mouse). `live` turns the tilt on.
 */
export function RelicCard({
  item,
  rarity,
  live = false,
  className = "",
}: {
  item: InventoryItem;
  rarity: Rarity;
  live?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { color, holo } = RARITY_STYLE[rarity];
  const Icon = ICONS[item.category];
  const bonus = Math.max(item.magicBonus ?? 0, item.magicAttackBonus ?? 0, item.magicDamageBonus ?? 0);

  useEffect(() => {
    const el = ref.current;
    if (!live || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // x, y in -1..1; written as CSS variables so tilting never re-renders.
    const set = (x: number, y: number) => {
      const cx = Math.max(-1, Math.min(1, x));
      const cy = Math.max(-1, Math.min(1, y));
      el.style.setProperty("--ry", `${cx * 14}deg`);
      el.style.setProperty("--rx", `${-cy * 14}deg`);
      el.style.setProperty("--mx", `${50 + cx * 50}%`);
      el.style.setProperty("--my", `${50 + cy * 50}%`);
    };
    // Phone held ~45° from flat is "neutral".
    const onOrient = (e: DeviceOrientationEvent) => set((e.gamma ?? 0) / 30, ((e.beta ?? 45) - 45) / 30);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // touch drags the sheet
      const r = el.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    };
    window.addEventListener("deviceorientation", onOrient);
    el.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("deviceorientation", onOrient);
      el.removeEventListener("pointermove", onMove);
    };
  }, [live]);

  return (
    <div
      ref={ref}
      className={`relic-card ${className}`}
      style={{ "--rarity": color, "--holo": holo } as React.CSSProperties}
    >
      <div className="relic-holo" aria-hidden="true" />
      <span className="relative font-heading italic text-[0.7em] tracking-wide" style={{ color }}>
        {RARITY_LABEL[rarity]}
      </span>
      <Icon className="relative w-[2.6em] h-[2.6em] my-auto opacity-90" strokeWidth={1.25} style={{ color }} />
      <span className="relative font-heading leading-tight text-foreground line-clamp-2">{item.name}</span>
      <span className="relative text-[0.7em] text-muted h-[1.4em]">
        {bonus > 0 && <span className="font-numeric text-accent">{formatModifier(bonus)}</span>}
        {bonus > 0 && item.attuned && " · "}
        {item.attuned && "Sintonizado"}
      </span>
    </div>
  );
}
