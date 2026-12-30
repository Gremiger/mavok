import { describe, it, expect } from "vitest";
import { turnSteps, type TurnState } from "./turnGuide";

const base: TurnState = {
  canReckless: true,
  recklessActive: false,
  attacks: 0,
  forcedSaves: 0,
  attacksPerAction: 1,
  lightHit: false,
  hasOffhand: true,
  used: [],
  rageActive: false,
  rageUsesLeft: 2,
  rageExtended: true,
  largeFormReady: false,
  bonusFeatures: [],
  speed: 35,
};
const step = (s: TurnState, id: string, skipped: Parameters<typeof turnSteps>[1] = []) =>
  turnSteps(s, skipped).find((x) => x.id === id)!;
const labels = (s: TurnState, id: string) => step(s, id).actions.map((a) => a.label);

describe("turnSteps", () => {
  it("asks for Rage first, before attacking, while there are uses and the Bonus Action is free", () => {
    expect(turnSteps(base, [])[0].id).toBe("rage");
    expect(turnSteps({ ...base, rageActive: true }, []).some((x) => x.id === "rage")).toBe(false);
    expect(turnSteps({ ...base, used: ["bonus"] }, []).some((x) => x.id === "rage")).toBe(false);
  });

  it("then Reckless, which closes once the first attack is made", () => {
    expect(turnSteps(base, ["rage"]).find((x) => !x.done)?.id).toBe("reckless");
    expect(step({ ...base, attacks: 1 }, "reckless").done).toBe(true);
    expect(turnSteps({ ...base, canReckless: false }, []).some((x) => x.id === "reckless")).toBe(false);
  });

  it("keeps Reckless open after a Grapple or Shove, which make no attack roll", () => {
    const s = { ...base, attacks: 1, forcedSaves: 1, attacksPerAction: 2 };
    expect(step(s, "reckless").done).toBe(false);
    expect(step({ ...s, attacks: 2 }, "reckless").done).toBe(true);
  });

  it("counts attacks against Extra Attack", () => {
    const s = { ...base, attacks: 1, attacksPerAction: 2 };
    expect(step(s, "action")).toMatchObject({ done: false, title: "Acción · Atacar 1/2", detail: "Te queda 1 ataque" });
    expect(step({ ...s, attacks: 2 }, "action").done).toBe(true);
  });

  it("keeps the second attack open after the first one spends the Action, and lets it be passed", () => {
    const s: TurnState = { ...base, attacks: 1, attacksPerAction: 2, used: ["action"] };
    expect(step(s, "action").done).toBe(false);
    expect(step(s, "action", ["action"]).done).toBe(true);
    expect(step({ ...base, used: ["action"] }, "action").done).toBe(true);
  });

  it("offers the off-hand attack only after a Light weapon attack", () => {
    expect(labels(base, "bonus")).not.toContain("Atacar con la otra mano");
    expect(labels({ ...base, lightHit: true }, "bonus")).toContain("Atacar con la otra mano");
  });

  it("offers Rage when there are uses, and warns when an active Rage isn't extended", () => {
    expect(labels(base, "bonus")).toContain("Entrar en Rage");
    expect(labels({ ...base, rageUsesLeft: 0 }, "bonus")).not.toContain("Entrar en Rage");
    const raging = { ...base, rageActive: true, rageExtended: false };
    expect(labels(raging, "bonus")).toContain("Extender la Rage");
    expect(step(raging, "end").detail).toMatch(/no está extendida/);
  });

  it("a skipped step counts as done", () => {
    expect(step(base, "move", ["move"]).done).toBe(true);
  });
});
