import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { useCombatRound } from "./useCombatRound";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let api: ReturnType<typeof useCombatRound>;

beforeEach(() => {
  localStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function Probe() {
  const round = useCombatRound();
  useEffect(() => {
    api = round;
  });
  return null;
}

describe("useCombatRound turn marks", () => {
  test("counts attacks and locks a rider until released, then a new round clears both", () => {
    act(() => root.render(<Probe />));
    act(() => api.setRound(1));
    act(() => api.countAttack(true));
    act(() => api.toggleRider("Divine Fury"));
    expect(api.marks).toEqual({ attacks: 1, forcedSaves: 0, riders: ["Divine Fury"], lightHit: true });
    expect(api.used).toEqual(["action"]);

    // "no lo usé · liberar" undoes a misclick
    act(() => api.toggleRider("Divine Fury"));
    expect(api.marks.riders).toEqual([]);
    act(() => api.toggleRider("Divine Fury"));

    act(() => api.setRound(2));
    expect(api.marks).toEqual({ attacks: 0, forcedSaves: 0, riders: [], lightHit: false });
  });

  test("a Grapple spends an attack and the Action, also on marks saved before forcedSaves existed", () => {
    localStorage.setItem("mavok_combat_round", "1");
    localStorage.setItem("mavok_turn_marks", JSON.stringify({ attacks: 1, riders: [], lightHit: false }));
    act(() => root.render(<Probe />));
    act(() => api.countAttack(false, true));
    expect(api.marks).toMatchObject({ attacks: 2, forcedSaves: 1 });
    expect(api.used).toEqual(["action"]);
  });

  test("survives a reload mid-turn", () => {
    act(() => root.render(<Probe />));
    act(() => api.setRound(3));
    act(() => api.toggleRider("Frenzy"));
    act(() => root.unmount());
    root = createRoot(container);
    act(() => root.render(<Probe />));
    expect(api.marks.riders).toEqual(["Frenzy"]);
  });
});
