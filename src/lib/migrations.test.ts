import { describe, it, expect } from "vitest";
import { migrateCharacterData } from "./migrations";
import { CURRENT_DATA_VERSION } from "./types";

function makeV1Data(overrides: Record<string, unknown> = {}) {
  return {
    id: "test-1",
    meta: {
      name: "Test",
      level: 1,
      proficiencyBonus: 2,
    },
    resources: {
      rpiRages: { total: 2, remaining: 2 },
    },
    combat: {
      maxHp: 16,
      currentHp: 16,
    },
    features: [{ name: "Rage", source: "Barbarian", description: "old text", level: 1 }],
    inventory: [{ id: "inv-1", name: "Item", quantity: 1 }],
    ...overrides,
  };
}

describe("migrateCharacterData", () => {
  it("migrates a v1 character all the way to CURRENT_DATA_VERSION with every field backfilled", () => {
    const raw = JSON.stringify(makeV1Data());
    const { data, migrated } = migrateCharacterData(raw);
    expect(migrated).toBe(true);

    const result = JSON.parse(data);
    expect(result._version).toBe(CURRENT_DATA_VERSION);
    expect(result.resources.rpiRages.slots).toEqual([true, true]);
    expect(result.resources.stoneEndurance).toEqual({ total: 2, remaining: 2 });
    expect(result.meta.portraitDataUrl).toBeNull();
    expect(result.levelUpHistory).toEqual([]);
    expect(result.inventory[0].value).toBeNull();
    expect(result.combat.recklessActive).toBe(false);
    expect(result.quickActions).toEqual([{ type: "rage" }, { type: "hpAdjust" }]);
    expect(result.combat.exhaustionLevel).toBe(0);
    expect(result.weaponMasteryUsedThisRest).toBe(false);
    expect(result.inventory[0].magicBonus).toBeNull();
    expect(result.inventory[0].magicBonusTargets).toEqual([]);
    expect(result.inventory[0].grantedAction).toBeNull();
    expect(result.inventory[0].magicAttackBonus).toBeNull();
    expect(result.inventory[0].magicDamageBonus).toBeNull();
    expect(result.inventory[0].baseWeaponName).toBeNull();
  });

  it("splits an old combined 'weapon' magic bonus into attack+damage bonuses", () => {
    const raw = JSON.stringify(
      makeV1Data({
        inventory: [
          {
            id: "inv-1",
            name: "+1 Maul",
            quantity: 1,
            magicBonus: 1,
            magicBonusTargets: ["weapon", "ac"],
          },
        ],
      })
    );
    const { data } = migrateCharacterData(raw);
    const result = JSON.parse(data);

    expect(result.inventory[0].magicAttackBonus).toBe(1);
    expect(result.inventory[0].magicDamageBonus).toBe(1);
    expect(result.inventory[0].magicBonusTargets).toEqual(["ac"]);
  });

  it("backfills versatileDamage on an old Versatile attack by matching the weapons catalog", () => {
    const raw = JSON.stringify(
      makeV1Data({
        attacks: [
          {
            id: "atk-1",
            name: "Longsword",
            attackBonus: 5,
            damage: "1d8+3",
            damageType: "Slashing",
            range: "5 ft",
            properties: ["Versatile"],
            mastery: null,
            masteryEffect: null,
            masterySaveDC: null,
          },
          {
            id: "atk-2",
            name: "Sickle",
            attackBonus: 5,
            damage: "1d4+3",
            damageType: "Slashing",
            range: "5 ft",
            properties: ["Light"],
            mastery: null,
            masteryEffect: null,
            masterySaveDC: null,
          },
        ],
      })
    );
    const { data } = migrateCharacterData(raw);
    const result = JSON.parse(data);

    expect(result.attacks[0].versatileDamage).toBe("1d10");
    expect(result.attacks[1].versatileDamage).toBeNull();
  });

  it("returns unmigrated data when already at CURRENT_DATA_VERSION", () => {
    const raw = JSON.stringify({ _version: CURRENT_DATA_VERSION, foo: "bar" });
    const { data, migrated } = migrateCharacterData(raw);
    expect(migrated).toBe(false);
    expect(data).toBe(raw);
  });

  it("returns the original data unmigrated when JSON is malformed", () => {
    const raw = "not json";
    const { data, migrated } = migrateCharacterData(raw);
    expect(migrated).toBe(false);
    expect(data).toBe(raw);
  });

  it("only applies remaining steps when starting from an intermediate version", () => {
    const raw = JSON.stringify({
      _version: 5,
      meta: { proficiencyBonus: 2 },
      resources: {
        rpiRages: { total: 2, remaining: 2, slots: [true, true] },
        stoneEndurance: { total: 2, remaining: 2 },
      },
      combat: { maxHp: 16, currentHp: 16 },
      features: [],
      inventory: [],
      levelUpHistory: [],
    });
    const { data } = migrateCharacterData(raw);
    const result = JSON.parse(data);

    expect(result._version).toBe(CURRENT_DATA_VERSION);
    // v3's "add Stone's Endurance feature if missing" step does not re-run when
    // starting from v5 — proves the loop only applies steps after currentVersion.
    expect(result.features).toEqual([]);
    // v8's step still applies since it's after the v5 starting point.
    expect(result.combat.exhaustionLevel).toBe(0);
  });

  it("does not overwrite a field the user already set before the version that backfills it", () => {
    const raw = JSON.stringify({
      _version: 5,
      meta: { proficiencyBonus: 2 },
      resources: {
        rpiRages: { total: 2, remaining: 2, slots: [true, true] },
        stoneEndurance: { total: 2, remaining: 2 },
      },
      combat: { maxHp: 16, currentHp: 16, recklessActive: true },
      features: [],
      inventory: [],
      levelUpHistory: [],
    });
    const { data } = migrateCharacterData(raw);
    const result = JSON.parse(data);

    // v6 backfills recklessActive only when undefined — it was already true here.
    expect(result.combat.recklessActive).toBe(true);
  });

  it("migration 13 backfills requiresAttunement and attuned on inventory items", () => {
    const raw = JSON.stringify({
      _version: 12,
      meta: { proficiencyBonus: 2 },
      resources: {
        rpiRages: { total: 2, remaining: 2, slots: [true, true] },
        stoneEndurance: { total: 2, remaining: 2 },
      },
      combat: { maxHp: 16, currentHp: 16 },
      features: [],
      inventory: [
        { id: "inv-1", name: "Old Item" },
        { id: "inv-2", name: "Already Set", requiresAttunement: true, attuned: true },
      ],
      levelUpHistory: [],
    });
    const { data } = migrateCharacterData(raw);
    const result = JSON.parse(data);

    expect(result._version).toBe(CURRENT_DATA_VERSION);
    expect(result.inventory[0].requiresAttunement).toBe(false);
    expect(result.inventory[0].attuned).toBe(false);
    // A field the data already had is left untouched by the backfill.
    expect(result.inventory[1].requiresAttunement).toBe(true);
    expect(result.inventory[1].attuned).toBe(true);
  });

  it("migration 14 adds the level-3 subclass features the old extractor dropped", () => {
    const raw = JSON.stringify({
      _version: 13,
      meta: { proficiencyBonus: 2, level: 3, subclass: "Path of the Zealot" },
      resources: { rpiRages: { total: 3, remaining: 3, slots: [true, true, true] } },
      combat: { maxHp: 30, currentHp: 30 },
      features: [{ name: "Path of the Zealot", source: "Path of the Zealot", description: "", level: 3 }],
      inventory: [],
      levelUpHistory: [],
    });
    const result = JSON.parse(migrateCharacterData(raw).data);
    const names = result.features.map((f: { name: string }) => f.name);
    expect(names).toEqual(["Path of the Zealot", "Divine Fury", "Warrior of the Gods"]);
  });
});

describe("migration backup pruning", () => {
  it("keeps the 5 newest backups even when versions cross into two digits", () => {
    localStorage.clear();
    // v9 backups are older than the v10+ ones; a string sort would wrongly treat "v10_" as oldest
    const old = [1, 2, 3, 4, 5].map((i) => `mavok_backup_pre_migration_v9_${1000 + i}`);
    for (const k of old) localStorage.setItem(k, "{}");
    localStorage.setItem("mavok_backup_pre_migration_v10_2000", "{}");

    migrateCharacterData(JSON.stringify({ ...makeV1Data(), _version: 12 }));

    const kept = Object.keys(localStorage).filter((k) => k.startsWith("mavok_backup_pre_migration_"));
    expect(kept).toHaveLength(5);
    expect(kept).toContain("mavok_backup_pre_migration_v10_2000");
    expect(kept).not.toContain(old[0]);
    expect(kept).not.toContain(old[1]);
    localStorage.clear();
  });
});

describe("migration 15", () => {
  it("adds an unused Large Form tracker", () => {
    const raw = JSON.stringify({
      _version: 14,
      meta: { proficiencyBonus: 2, level: 5 },
      resources: { rpiRages: { total: 3, remaining: 3, slots: [true, true, true] }, stoneEndurance: { total: 3, remaining: 3 } },
      combat: { maxHp: 50, currentHp: 50 },
      features: [],
      inventory: [],
      levelUpHistory: [],
    });
    const result = JSON.parse(migrateCharacterData(raw).data);
    expect(result.resources.largeForm).toEqual({ total: 1, remaining: 1, active: false });
  });
});

describe("migration 16", () => {
  it("adds a full Warrior of the Gods pool", () => {
    const raw = JSON.stringify({ ...makeV1Data(), _version: 15 });
    expect(JSON.parse(migrateCharacterData(raw).data).resources.warriorDiceSpent).toBe(0);
  });
});
