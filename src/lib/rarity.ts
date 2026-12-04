import { MAGIC_ITEMS } from "@/data/magic-items";
import type { InventoryItem } from "./types";

export type Rarity = "common" | "uncommon" | "rare" | "very rare" | "legendary" | "artifact";

export const RARITY_LABEL: Record<Rarity, string> = {
  common: "Común",
  uncommon: "Poco común",
  rare: "Rara",
  "very rare": "Muy rara",
  legendary: "Legendaria",
  artifact: "Artefacto",
};

// +N variants (5etools magicvariants.json, XDMG): armor runs one step above weapons and shields.
const WEAPON_BY_BONUS: Rarity[] = ["uncommon", "rare", "very rare"];
const ARMOR_BY_BONUS: Rarity[] = ["rare", "very rare", "legendary"];

/** The item's rarity, or null if it isn't magic. Catalog items by name; +N gear by its bonus. */
export function itemRarity(item: InventoryItem): Rarity | null {
  const known = MAGIC_ITEMS.find((m) => m.name === item.name);
  if (known) return known.rarity as Rarity;
  const bonus = Math.max(item.magicBonus ?? 0, item.magicAttackBonus ?? 0, item.magicDamageBonus ?? 0);
  if (bonus <= 0 && !item.requiresAttunement) return null;
  const isArmor = item.category === "armor" && !/shield/i.test(item.name + (item.baseWeaponName ?? ""));
  const table = isArmor ? ARMOR_BY_BONUS : WEAPON_BY_BONUS;
  return table[Math.min(Math.max(bonus, 1), 3) - 1];
}
