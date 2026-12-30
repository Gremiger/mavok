"use client";

import { Modal } from "@/components/ui/Modal";
import { useCharacterContext } from "@/lib/context";
import { carryLimits, currentSpeed, jumpDistances } from "@/lib/strength";

function Figure({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="stone-card rounded-xl px-2 py-2.5 text-center">
      <p className="text-xs text-muted">{label}</p>
      <p className="font-numeric font-black text-2xl text-accent">
        {value} <span className="text-sm font-normal text-muted">{unit}</span>
      </p>
    </div>
  );
}

/** "¿Puedo?": what Mavok's Strength allows right now (jump, carry, push). */
export function CanIModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { character } = useCharacterContext();
  if (!character) return null;

  const { attributes, features, inventory, meta, resources } = character;
  const { long, high } = jumpDistances(attributes.str);
  const { carry, push } = carryLimits(character);
  const speed = currentSpeed(character);
  const carried = inventory.reduce((sum, i) => sum + (i.weight ?? 0) * i.quantity, 0);
  const inLargeForm = resources.largeForm.active;
  const largeFormLimits =
    !inLargeForm && features.some((f) => f.name === "Large Form" && f.level <= meta.level)
      ? carryLimits(character, true)
      : null;

  return (
    <Modal open={open} onClose={onClose} title="¿Puedo?">
      <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
        <section className="space-y-2">
          <h3 className="font-heading text-accent">Saltar</h3>
          <div className="grid grid-cols-2 gap-2">
            <Figure label="A lo largo, con carrera" value={long.running} unit="ft" />
            <Figure label="A lo largo, parado" value={long.standing} unit="ft" />
            <Figure label="A lo alto, con carrera" value={high.running} unit="ft" />
            <Figure label="A lo alto, parado" value={high.standing} unit="ft" />
          </div>
          <p className="text-xs text-muted">
            «Con carrera» es moverte 10 ft justo antes. Cada pie saltado gasta movimiento, y tu Velocidad es {speed} ft.
          </p>
          {speed < 10 + long.running && (
            <p className="text-xs text-accent">
              Con {speed} ft no completás la carrera y el salto largo entero sin Dash.
            </p>
          )}
          <p className="text-xs text-muted">
            Si caés en terreno difícil: Acrobatics CD 10 o quedás Prone.
          </p>
        </section>

        <section className="space-y-2">
          <h3 className="font-heading text-accent">Cargar y empujar</h3>
          <div className="grid grid-cols-2 gap-2">
            <Figure label="Cargar" value={carry} unit="lb" />
            <Figure label="Empujar, arrastrar, levantar" value={push} unit="lb" />
          </div>
          <p className="text-xs text-muted">
            Tu inventario pesa {carried} lb. Si movés más de {carry} lb, tu Velocidad es de 5 ft como máximo.
          </p>
          <p className="text-xs text-muted">
            {inLargeForm
              ? "Incluye Powerful Build y Large Form."
              : `Incluye Powerful Build.${largeFormLimits ? ` En Large Form: ${largeFormLimits.carry} y ${largeFormLimits.push} lb.` : ""}`}
          </p>
        </section>
      </div>
    </Modal>
  );
}
