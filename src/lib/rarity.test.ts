import { describe, expect, it } from "vitest";
import { itemRarity } from "./rarity";
import type { InventoryItem } from "./types";

const base: InventoryItem = {
  id: "x", name: "Thing", quantity: 1, weight: null, value: null, category: "gear", equipped: false,
  description: "", magicBonus: null, magicBonusTargets: [], magicAttackBonus: null, magicDamageBonus: null,
  baseWeaponName: null, grantedAction: null, requiresAttunement: false, attuned: false,
};

describe("itemRarity", () => {
  it("is null for mundane gear", () => {
    expect(itemRarity(base)).toBeNull();
  });
  it("reads catalog items by name", () => {
    expect(itemRarity({ ...base, name: "+1 Rod of the Pact Keeper" })).toBe("uncommon");
  });
  it("rates +N weapons, shields and armor per XDMG", () => {
    expect(itemRarity({ ...base, name: "Maul", category: "weapon", magicAttackBonus: 2, magicDamageBonus: 2 })).toBe("rare");
    expect(itemRarity({ ...base, name: "Shield", category: "armor", magicBonus: 1 })).toBe("uncommon");
    expect(itemRarity({ ...base, name: "Half Plate", category: "armor", magicBonus: 1 })).toBe("rare");
    expect(itemRarity({ ...base, name: "Plate", category: "armor", magicBonus: 3 })).toBe("legendary");
  });
  it("treats an unknown attunement item as uncommon", () => {
    expect(itemRarity({ ...base, requiresAttunement: true })).toBe("uncommon");
  });
});
