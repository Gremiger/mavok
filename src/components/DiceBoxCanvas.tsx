"use client";

export function DiceBoxCanvas() {
  return (
    <div
      id="dice-box-canvas"
      // Above TableMode (90), below Modal (100), so 3D dice show in table mode.
      className="fixed inset-0 z-[95] pointer-events-none"
      style={{ pointerEvents: "none" }}
    />
  );
}
