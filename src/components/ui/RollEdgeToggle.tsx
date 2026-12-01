"use client";

import { useSyncExternalStore } from "react";
import { getNextEdge, setNextEdge, subscribeNextEdge, type D20Edge } from "@/lib/rollEdge";

// What each condition does to *your own* d20 tests (5etools conditions.ts, XPHB).
// Hints only: several depend on the situation, so the player decides.
const CONDITION_HINTS: Record<string, string> = {
  Blinded: "desventaja en tus ataques",
  Frightened: "desventaja en pruebas y ataques mientras veas la fuente del miedo",
  Grappled: "desventaja en ataques contra otro que no sea quien te agarra",
  Incapacitated: "desventaja en Iniciativa",
  Poisoned: "desventaja en ataques y pruebas de característica",
  Prone: "desventaja en tus ataques",
  Restrained: "desventaja en ataques y salvaciones de DES",
  Invisible: "ventaja en tus ataques",
};

const OPTIONS: [D20Edge, string][] = [
  [null, "Normal"],
  ["adv", "Ventaja"],
  ["dis", "Desventaja"],
];

/** One-shot Advantage/Disadvantage for the next d20 test, wherever it's rolled. */
export function RollEdgeToggle({ conditions }: { conditions: string[] }) {
  const edge = useSyncExternalStore(subscribeNextEdge, getNextEdge, () => null);
  const hints = conditions.filter((c) => c in CONDITION_HINTS);
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <span className="font-heading italic text-sm text-muted shrink-0">Próximo d20</span>
        <div role="group" aria-label="Próxima tirada de d20" className="flex flex-1 rounded-lg border border-border overflow-hidden text-sm">
          {OPTIONS.map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={edge === value}
              onClick={() => setNextEdge(value)}
              className={`flex-1 h-8 transition-colors ${
                edge === value
                  ? value === "dis"
                    ? "bg-danger text-background"
                    : value === "adv"
                      ? "bg-success text-background"
                      : "bg-card text-foreground"
                  : "text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {hints.length > 0 && (
        <p className="text-xs text-muted leading-snug">
          {hints.map((c) => `${c}: ${CONDITION_HINTS[c]}`).join(" · ")}
        </p>
      )}
    </div>
  );
}
