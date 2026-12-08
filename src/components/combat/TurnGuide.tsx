"use client";

import { useState } from "react";
import { turnSteps, type StepAction, type StepId, type TurnState } from "@/lib/turnGuide";

/**
 * Mesa's step-by-step turn: the first step not done is highlighted with its
 * options; the rest show as a checklist. Skips reset with each new round.
 */
export function TurnGuide({
  round,
  state,
  onAction,
}: {
  round: number;
  state: TurnState;
  /** Everything but "skip", which the guide handles itself. */
  onAction: (action: Exclude<StepAction, "skip">) => void;
}) {
  const [skipped, setSkipped] = useState<StepId[]>([]);
  const [prevRound, setPrevRound] = useState(round);
  if (round !== prevRound) {
    setPrevRound(round);
    setSkipped([]);
  }

  const steps = turnSteps(state, skipped);
  const current = steps.find((s) => !s.done);

  return (
    <section className="stone-card rounded-2xl p-3 space-y-2" aria-label="Asistente de turno">
      <p className="font-heading italic text-sm text-muted">Tu turno, paso a paso</p>
      <ol className="space-y-2">
        {steps.map((s) => {
          const isCurrent = s === current;
          return (
            <li
              key={s.id}
              aria-current={isCurrent ? "step" : undefined}
              className={`rounded-xl ${isCurrent ? "border-2 border-accent p-3" : "px-3 py-1"}`}
            >
              <p className={`font-heading ${isCurrent ? "text-xl" : "text-base"} ${s.done ? "text-muted line-through" : ""}`}>
                <span aria-hidden="true" className="inline-block w-5">{s.done ? "✓" : isCurrent ? "›" : "·"}</span>
                {s.title}
              </p>
              {isCurrent && s.detail && <p className="text-sm text-muted mt-0.5 ml-5">{s.detail}</p>}
              {isCurrent && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {s.actions.map((a, i) => (
                    <button
                      key={`${a.label}-${i}`}
                      type="button"
                      onClick={() => (a.action === "skip" ? setSkipped((k) => [...k, s.id]) : onAction(a.action))}
                      className={`min-h-12 px-4 rounded-xl font-heading text-base active:scale-95 transition-transform ${
                        i === 0 && a.action !== "skip" ? "btn-primary" : "border border-border text-foreground"
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
