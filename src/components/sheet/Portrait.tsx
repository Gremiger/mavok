"use client";

import { User } from "lucide-react";
import { useEffects } from "@/components/effects/EffectsProvider";

const EMBERS = [
  [20, 0],
  [50, 0.7],
  [78, 1.3],
] as const;

// Elder Futhark, drawn as strokes in a 10×10 box (runic fonts are missing on many phones). One per level.
const RUNES = [
  "M3 1V9M3 3L7 1M3 5L7 3", "M3 9V1L7 4V9", "M3 1V9M3 3L6 5L3 7", "M3 1V9M3 1L7 3M3 4L7 6",
  "M3 9V1L6 3L3 5L7 9", "M7 1L3 5L7 9", "M2 1L8 9M8 1L2 9", "M3 1V9M3 1L7 3L3 5",
  "M3 1V9M7 1V9M3 4L7 6", "M5 1V9M3 4L7 6", "M5 1V9", "M4 2L2 4L4 6M6 4L8 6L6 8",
  "M5 1V9M5 1L7 3M5 9L3 7", "M3 1V9M3 1L6 3M3 9L6 7", "M5 1V9M5 4L2 1M5 4L8 1", "M7 1L3 4L7 6L3 9",
  "M5 1V9M5 1L2 4M5 1L8 4", "M3 1V9M3 1L7 3L3 5L7 7L3 9", "M2 9V1L5 4L8 1V9", "M2 9V1L8 6M8 9V1L2 6",
];
// Subclass, Extra Attack, Relentless Rage, Primal Champion (barbarian-progression.ts).
const MILESTONES = new Set([3, 5, 11, 20]);
const RING = 88; // svg box; the 64px portrait sits 12px in from each side
const EDGE = 6; // runes run along a square 6px in from the svg edge

/** Point at distance t along the square's perimeter, clockwise from the top centre. */
function onSquare(t: number): [number, number] {
  const side = RING - 2 * EDGE;
  const d = (t + side / 2) % (side * 4);
  const k = Math.floor(d / side);
  const r = d - k * side;
  return [
    [EDGE + r, EDGE],
    [RING - EDGE, EDGE + r],
    [RING - EDGE - r, RING - EDGE],
    [EDGE, RING - EDGE - r],
  ][k] as [number, number];
}

function RuneRing({ level, raging }: { level: number; raging: boolean }) {
  const step = ((RING - 2 * EDGE) * 4) / RUNES.length;
  return (
    <svg
      className={`rune-ring ${raging ? "is-raging" : ""}`}
      viewBox={`0 0 ${RING} ${RING}`}
      role="img"
      aria-label={`Runas grabadas: nivel ${level} de 20`}
    >
      {RUNES.map((d, i) => {
        const [x, y] = onSquare(i * step);
        const lvl = i + 1;
        if (lvl > level) return <circle key={i} cx={x} cy={y} r={0.9} className="rune-empty" />;
        return (
          <path
            key={i}
            d={d}
            transform={`translate(${x - 4} ${y - 4}) scale(0.8)`}
            className={MILESTONES.has(lvl) ? "rune rune-milestone" : "rune"}
          />
        );
      })}
    </svg>
  );
}

export type PortraitState = "down" | "raging" | "bloodied" | "calm";

/** What the portrait should show; 0 HP wins over Rage, Rage over being Bloodied (≤ half HP). */
export function portraitState(hp: number, maxHp: number, raging: boolean): PortraitState {
  if (hp <= 0) return "down";
  if (raging) return "raging";
  return hp <= maxHp / 2 ? "bloodied" : "calm";
}

export const PORTRAIT_CAPTION: Record<PortraitState, string> = {
  down: "inconsciente",
  raging: "en Rage",
  bloodied: "malherido",
  calm: "",
};

/** The character's portrait, marked by how the fight is going: Rage, wounds, 0 HP, Exhaustion. */
export function Portrait({
  src,
  name,
  state,
  wounded,
  exhaustion,
  level,
}: {
  src: string | null;
  name: string;
  state: PortraitState;
  /** Claw marks stay while raging if HP is also at half or less. */
  wounded: boolean;
  exhaustion: number;
  level: number;
}) {
  const { flashy } = useEffects();
  const caption = PORTRAIT_CAPTION[state];
  return (
    <div
      className={`portrait is-${state} ${flashy ? "is-animated" : ""} w-16 h-16 shrink-0`}
      style={{ "--exh": exhaustion } as React.CSSProperties}
    >
      <RuneRing level={level} raging={state === "raging"} />
      <div className="portrait-frame">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URL from LocalStorage; static export has no image optimizer
          <img src={src} alt={caption ? `${name}, ${caption}` : name} className="portrait-img w-full h-full object-cover" />
        ) : (
          <div className="portrait-img stone-card w-full h-full flex items-center justify-center text-muted" role="img" aria-label={caption ? `${name}, ${caption}` : name}>
            <User size={26} strokeWidth={1.5} />
          </div>
        )}
        {(wounded || state === "down") && (
          <svg className="portrait-claws" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M22 8 L58 70" />
            <path d="M40 4 L76 66" />
            <path d="M58 2 L92 60" />
          </svg>
        )}
      </div>
      {state === "raging" &&
        flashy &&
        EMBERS.map(([left, delay]) => (
          <span key={left} className="ember-wisp" style={{ left: `${left}%`, bottom: "85%", animationDelay: `${delay}s` }} />
        ))}
    </div>
  );
}
