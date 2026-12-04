// Poses for a hand of cards fanned out in an arc. The spring-arc idea comes
// from Amicro's CardArc5 (github.com/Subhan-code/Amicro--Micro-transitions-),
// generalised from a fixed five cards to any count and clamped to fit a phone.

export interface FanPose {
  rotate: number;
  x: number;
  y: number;
  scale: number;
  zIndex: number;
}

// A 7rem card fanned to the edge needs spread/2 + ROOM_PX + half a card + the
// rotated top's swing (~26px). 170px fits a 360px phone; wider hands pass a
// bigger spread (WeaponHand measures its row). Flat so each strip is pickable.
const MAX_STEP_DEG = 8;
const MAX_SPREAD_DEG = 20;
const MAX_STEP_PX = 60;
const DEFAULT_SPREAD_PX = 170;
const ROOM_PX = 14; // cards beside the selected one step aside so it shows whole
const CURVE_PX = 4; // how far the edges dip per step from the middle
const LIFT_PX = 30;

export function fanPoses(
  count: number,
  { open, selected, spreadPx = DEFAULT_SPREAD_PX }: { open: boolean; selected: number | null; spreadPx?: number }
): FanPose[] {
  const center = (count - 1) / 2;
  const steps = Math.max(count - 1, 1);
  const degStep = Math.min(MAX_STEP_DEG, MAX_SPREAD_DEG / steps);
  const pxStep = Math.min(MAX_STEP_PX, spreadPx / steps);

  return Array.from({ length: count }, (_, i) => {
    const dist = i - center;
    if (!open) {
      // A loose deck: a hair of rotation and offset so it reads as a pile.
      return { rotate: dist * 1.5, x: 0, y: -i * 1.5, scale: 1, zIndex: i };
    }
    const isSelected = selected === i;
    const room = selected === null || isSelected ? 0 : Math.sign(i - selected) * ROOM_PX;
    return {
      rotate: isSelected ? 0 : dist * degStep,
      x: dist * pxStep + room,
      y: dist * dist * CURVE_PX - (isSelected ? LIFT_PX : 0),
      scale: isSelected ? 1.08 : 1,
      // Keeps its place in the pile: on top it would hide its right-hand neighbour.
      zIndex: i,
    };
  });
}

/**
 * Index of the card shown at `x` (px from the hand's centre): the topmost card
 * whose width covers it, as the eye sees the overlap; past the ends, the nearest.
 * Rotation is ignored, so the whole height of the hand counts as a tap zone.
 */
export function cardAt(poses: FanPose[], x: number, halfWidth: number): number {
  let best = -1;
  poses.forEach((p, i) => {
    if (Math.abs(p.x - x) <= halfWidth && (best === -1 || p.zIndex > poses[best].zIndex)) best = i;
  });
  if (best !== -1) return best;
  return x < 0 ? 0 : poses.length - 1;
}
