import { describe, it, expect } from "vitest";
import { ruleEdge, ruleEdgeLabel, damageRiders, featureTiming, endRageIfIncapacitated, autoFailSave } from "./ruleEdges";
import { MAVOK_DEFAULT } from "../data/mavok-default";
import type { Character } from "./types";

function char(patch: { rage?: boolean; reckless?: boolean; conditions?: string[]; dangerSense?: boolean } = {}): Character {
  const c = structuredClone(MAVOK_DEFAULT);
  c.meta.level = 3;
  c.resources.rpiRages.active = !!patch.rage;
  c.combat.recklessActive = !!patch.reckless;
  c.combat.conditions = patch.conditions ?? [];
  if (patch.dangerSense) c.features.push({ name: "Danger Sense", source: "Bárbaro", description: "", level: 2 });
  return c;
}

const maul = MAVOK_DEFAULT.attacks[0];

describe("ruleEdge", () => {
  it("Rage gives Advantage on STR checks and saves, not on other abilities", () => {
    expect(ruleEdge(char({ rage: true }), { kind: "check", ability: "str" })).toMatchObject({ edge: "adv", adv: ["Rage"] });
    expect(ruleEdge(char({ rage: true }), { kind: "save", ability: "str" }).edge).toBe("adv");
    expect(ruleEdge(char({ rage: true }), { kind: "check", ability: "dex" }).edge).toBe(null);
    expect(ruleEdge(char(), { kind: "check", ability: "str" }).edge).toBe(null);
  });

  it("Reckless Attack gives Advantage on STR attacks only", () => {
    expect(ruleEdge(char({ reckless: true }), { kind: "attack", attack: maul }).edge).toBe("adv");
    const bow = { ...maul, range: "150/600 ft", properties: ["Ammunition", "Two-Handed"] };
    expect(ruleEdge(char({ reckless: true }), { kind: "attack", attack: bow }).edge).toBe(null);
  });

  it("Danger Sense stops working while Incapacitated (or a condition that includes it)", () => {
    expect(ruleEdge(char({ dangerSense: true }), { kind: "save", ability: "dex" }).edge).toBe("adv");
    expect(ruleEdge(char({ dangerSense: true, conditions: ["Stunned"] }), { kind: "save", ability: "dex" }).edge).toBe(null);
  });

  it("Advantage and Disadvantage cancel, and the label says why", () => {
    const r = ruleEdge(char({ rage: true, conditions: ["Poisoned"] }), { kind: "check", ability: "str" });
    expect(r.edge).toBe(null);
    expect(ruleEdgeLabel(r)).toBe("Se anulan · Rage / Poisoned");
  });

  it("Prone gives Disadvantage on attacks", () => {
    const r = ruleEdge(char({ conditions: ["Prone"] }), { kind: "attack", attack: maul });
    expect(r.edge).toBe("dis");
    expect(ruleEdgeLabel(r)).toBe("Desventaja · Prone");
  });
});

describe("damageRiders", () => {
  it("Frenzy needs Rage and Reckless Attack; Divine Fury only Rage", () => {
    const c = char({ rage: true });
    c.features.push({ name: "Frenzy", source: "x", description: "", level: 3 });
    expect(damageRiders(c, maul, 2)).toEqual([]);
    c.combat.recklessActive = true;
    expect(damageRiders(c, maul, 2)[0]).toMatchObject({ name: "Frenzy", dice: "2d6" });

    const z = char({ rage: true });
    z.features.push({ name: "Divine Fury", source: "x", description: "", level: 3 });
    expect(damageRiders(z, maul, 2)[0]).toMatchObject({ name: "Divine Fury", dice: "1d6+1" });
    expect(damageRiders(char(), maul, 2)).toEqual([]);
  });
});

describe("featureTiming", () => {
  const f = (name: string, description = "") => ({ name, source: "x", description, level: 1 });
  it("hides features that have their own controls and classifies the rest", () => {
    expect(featureTiming(f("Rage", "Bonus Action para entrar"))).toBe(null);
    expect(featureTiming(f("Warrior of the Gods", "As a Bonus Action, you can expend dice"))).toBe("bonus");
    expect(featureTiming(f("Mindless Rage", "You have Immunity to the Charmed"))).toBe("passive");
    expect(featureTiming(f("Divine Fury", "first creature you hit"))).toBe("onHit");
    expect(featureTiming(f("Sentinel", "you can take a Reaction to make a melee attack"))).toBe("reaction");
  });
});

describe("initiative edge", () => {
  it("Feral Instinct gives Advantage on Initiative", () => {
    const c = char();
    c.features.push({ name: "Feral Instinct", source: "x", description: "", level: 7 });
    c.meta.level = 7;
    expect(ruleEdge(c, { kind: "initiative" }).edge).toBe("adv");
  });
});

describe("endRageIfIncapacitated", () => {
  it("ends Rage at 0 HP or with an incapacitating condition, and leaves it otherwise", () => {
    expect(endRageIfIncapacitated(char({ rage: true })).resources.rpiRages.active).toBe(true);
    expect(endRageIfIncapacitated(char({ rage: true, conditions: ["Stunned"] })).resources.rpiRages.active).toBe(false);
    const down = char({ rage: true });
    down.combat.currentHp = 0;
    expect(endRageIfIncapacitated(down).resources.rpiRages.active).toBe(false);
  });
});

describe("Large Form", () => {
  it("gives Advantage on STR checks only while active", () => {
    const c = char();
    c.resources.largeForm.active = true;
    expect(ruleEdge(c, { kind: "check", ability: "str" }).adv).toEqual(["Large Form"]);
    expect(ruleEdge(c, { kind: "save", ability: "str" }).edge).toBe(null);
  });
});

describe("Relentless Rage", () => {
  it("keeps the Rage at 0 HP so its save can be made, but not when Stunned", () => {
    const c = char({ rage: true });
    c.meta.level = 11;
    c.features.push({ name: "Relentless Rage", source: "x", description: "", level: 11 });
    c.combat.currentHp = 0;
    expect(endRageIfIncapacitated(c).resources.rpiRages.active).toBe(true);
    c.combat.conditions = ["Stunned"];
    expect(endRageIfIncapacitated(c).resources.rpiRages.active).toBe(false);
  });
});

describe("featureTiming exceptions", () => {
  it("lists Rage of the Gods with the passives, not as a Reaction", () => {
    expect(featureTiming({ name: "Rage of the Gods", source: "x", description: "you can take a Reaction", level: 14 })).toBe("passive");
  });
});

describe("autoFailSave", () => {
  it("fails STR and DEX saves under Stunned or at 0 HP, never other saves", () => {
    expect(autoFailSave(char({ conditions: ["Stunned"] }), "dex")).toBe("Stunned");
    expect(autoFailSave(char({ conditions: ["Stunned"] }), "con")).toBe(null);
    expect(autoFailSave(char({ conditions: ["Poisoned"] }), "str")).toBe(null);
    const down = char();
    down.combat.currentHp = 0;
    expect(autoFailSave(down, "str")).toBe("Unconscious (0 HP)");
  });
});
