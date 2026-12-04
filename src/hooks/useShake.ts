"use client";

import { useEffect, useRef } from "react";

const GRAVITY = 9.81;
// m/s² beyond gravity that counts as a deliberate shake, not walking or setting the phone down.
const THRESHOLD = 14;
const COOLDOWN_MS = 1200;

/** Whether one devicemotion sample is a shake. `withGravity` = the reading includes gravity. */
export function isShake(x: number, y: number, z: number, withGravity: boolean): boolean {
  const magnitude = Math.hypot(x, y, z);
  return (withGravity ? Math.abs(magnitude - GRAVITY) : magnitude) > THRESHOLD;
}

type MotionPermission = { requestPermission?: () => Promise<string> };

/**
 * Calls `onShake` when the phone is shaken (at most once per cooldown).
 * iOS only shares motion after a user gesture, so the first tap anywhere asks.
 */
export function useShake(onShake: () => void, enabled: boolean) {
  const handler = useRef(onShake);
  useEffect(() => {
    handler.current = onShake;
  });

  useEffect(() => {
    if (!enabled || typeof DeviceMotionEvent === "undefined") return;
    let last = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.acceleration?.x != null ? e.acceleration : e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const now = Date.now();
      if (now - last < COOLDOWN_MS || !isShake(a.x, a.y, a.z, a !== e.acceleration)) return;
      last = now;
      handler.current();
    };
    window.addEventListener("devicemotion", onMotion);

    const ask = () => (DeviceMotionEvent as unknown as MotionPermission).requestPermission?.().catch(() => {});
    document.addEventListener("pointerdown", ask, { once: true });
    return () => {
      window.removeEventListener("devicemotion", onMotion);
      document.removeEventListener("pointerdown", ask);
    };
  }, [enabled]);
}
