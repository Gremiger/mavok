// Geometry for the weapon wheel (WeaponRadial.tsx): items evenly round a circle,
// the first at the top, and which item a pointer at (dx, dy) from the centre points at.

/** Position of item i of n on a circle of radius r, clockwise from 12 o'clock. */
export function radialPosition(i: number, n: number, r: number): { x: number; y: number } {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
}

/** Item whose sector contains the direction (dx, dy), or null inside the dead zone. */
export function radialIndex(dx: number, dy: number, n: number, deadZone: number): number | null {
  if (n === 0 || Math.hypot(dx, dy) < deadZone) return null;
  // angle clockwise from 12 o'clock, shifted half a sector so item 0 is centred on the top
  const turn = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI / n + 4 * Math.PI) % (2 * Math.PI);
  return Math.floor((turn / (2 * Math.PI)) * n) % n;
}
