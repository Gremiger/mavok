/**
 * Damage taken, in XPHB order: reductions first (Stone's Endurance), then Resistance
 * (halved, round down), then Temporary Hit Points absorb what's left.
 */
export function applyDamage(opts: { amount: number; reduction: number; resistant: boolean; hp: number; temp: number }) {
  const reduced = Math.max(0, opts.amount - opts.reduction);
  const taken = opts.resistant ? Math.floor(reduced / 2) : reduced;
  const absorbed = Math.min(opts.temp, taken);
  return { taken, hp: Math.max(0, opts.hp - (taken - absorbed)), temp: opts.temp - absorbed };
}
