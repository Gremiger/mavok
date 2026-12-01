/**
 * Advantage/Disadvantage the player sets by hand for the *next* d20 test
 * (conditions, DM calls). One-shot: the next d20 roll consumes it.
 * In memory only — a pending choice shouldn't survive a reload.
 */
export type D20Edge = "adv" | "dis" | null;

const EVENT = "mavok-roll-edge";
let pending: D20Edge = null;

function emit() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export function setNextEdge(edge: D20Edge): void {
  pending = edge;
  emit();
}

export function consumeNextEdge(): D20Edge {
  const edge = pending;
  if (edge) {
    pending = null;
    emit();
  }
  return edge;
}

/** XPHB: a roll has at most one Advantage and one Disadvantage, and the two cancel. */
export function combineEdges(a: D20Edge, b: D20Edge): D20Edge {
  if (!a) return b;
  if (!b) return a;
  return a === b ? a : null;
}

export function subscribeNextEdge(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function getNextEdge(): D20Edge {
  return pending;
}
