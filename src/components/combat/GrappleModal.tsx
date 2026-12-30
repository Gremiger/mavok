"use client";

import { useState } from "react";
import { GhostChip } from "@/components/ui/GhostChip";
import { Modal } from "@/components/ui/Modal";
import { useCharacterContext } from "@/lib/context";
import { unarmedSaveDC } from "@/lib/strength";

type Option = "grapple" | "shove";
type Outcome = "failed" | "saved";

/** Grapple and Shove (XPHB Unarmed Strike): the target saves against a fixed DC, nobody rolls to hit. */
export function GrappleModal({
  open,
  onClose,
  onResolved,
}: {
  open: boolean;
  onClose: () => void;
  /** Called once per attempt: it spends one of the turn's attacks. */
  onResolved: () => void;
}) {
  const { character } = useCharacterContext();
  const [option, setOption] = useState<Option>("grapple");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setOutcome(null);
  }

  if (!character) return null;

  const dc = unarmedSaveDC(character);
  const maxSize = character.resources.largeForm.active ? "Huge" : "Large";
  const twoHanded = character.attacks.filter((a) => a.properties.includes("Two-Handed")).map((a) => a.name);

  function resolve(next: Outcome) {
    // Correcting a mis-tap doesn't spend another attack.
    if (outcome === null) onResolved();
    setOutcome(next);
  }

  const results: Record<Option, string[]> = {
    grapple: [
      "Queda Grappled: Velocidad 0 y Desventaja en ataques contra cualquiera que no seas vos.",
      "Podés arrastrarlo: cada pie te cuesta 1 pie extra, salvo que sea Tiny o dos o más tamaños menor que vos.",
      `Para zafar gasta su acción: Athletics o Acrobatics contra CD ${dc}. Lo soltás cuando quieras, sin acción.`,
      "Si después lo tumbás con Shove, no puede levantarse mientras lo tengas agarrado.",
    ],
    shove: [
      "Elegí: lo empujás 5 ft o queda Prone.",
      "Prone: a 5 ft o menos lo atacan con Ventaja; desde más lejos, con Desventaja.",
      "Para levantarse gasta la mitad de su Velocidad.",
    ],
  };

  return (
    <Modal open={open} onClose={onClose} title="Agarrar o empujar">
      <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
        <div className="flex gap-2">
          {(["grapple", "shove"] as const).map((o) => (
            <GhostChip
              key={o}
              solid={option === o}
              onClick={() => {
                setOption(o);
                setOutcome(null);
              }}
            >
              {o === "grapple" ? "Agarrar (Grapple)" : "Empujar (Shove)"}
            </GhostChip>
          ))}
        </div>

        <div className="stone-card rounded-xl p-3 text-center">
          <p className="text-sm text-muted">El objetivo se salva con FUE o DES, elige él</p>
          <p className="font-numeric font-black text-5xl text-accent">CD {dc}</p>
          <p className="text-xs text-muted mt-1">Reemplaza un ataque · alcance 5 ft · tamaño {maxSize} o menor</p>
        </div>

        {option === "grapple" && (
          <p className="text-xs text-muted">
            Necesitás una mano libre.
            {twoHanded.length > 0 && ` Mientras lo agarres no podés atacar a dos manos: ${twoHanded.join(", ")}.`}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          {(["failed", "saved"] as const).map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={outcome === o}
              onClick={() => resolve(o)}
              className={`min-h-12 rounded-xl font-heading active:scale-95 transition-transform ${
                outcome === o ? "btn-primary" : "border border-border text-foreground"
              }`}
            >
              {o === "failed" ? "Falló" : "Se salvó"}
            </button>
          ))}
        </div>

        <div aria-live="polite">
          {outcome === "saved" && <p className="text-sm text-muted">No pasa nada, pero gastaste ese ataque.</p>}
          {outcome === "failed" && (
            <ul className="space-y-1.5 text-sm text-foreground/80 list-disc pl-4">
              {results[option].map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </div>
        {outcome !== null && <GhostChip onClick={() => setOutcome(null)}>Otro intento</GhostChip>}
      </div>
    </Modal>
  );
}
