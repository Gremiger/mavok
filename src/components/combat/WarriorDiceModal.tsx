"use client";

import { Modal } from "@/components/ui/Modal";

/** Zealot's Warrior of the Gods: pick how many d12s of the pool to spend healing yourself. */
export function WarriorDiceModal({
  open,
  onClose,
  remaining,
  total,
  onSpend,
}: {
  open: boolean;
  onClose: () => void;
  remaining: number;
  total: number;
  onSpend: (dice: number) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Warrior of the Gods">
      <div className="space-y-3">
        <p className="text-sm text-muted">
          Bonus Action · te curás lo que tires. Quedan {remaining}/{total}d12; se recuperan en un descanso largo.
        </p>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: remaining }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onSpend(n)}
              className="h-14 rounded-xl btn-primary font-numeric text-lg active:scale-95 transition-transform"
            >
              {n}d12
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
