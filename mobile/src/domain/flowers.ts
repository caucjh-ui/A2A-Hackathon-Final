import type { ImageSourcePropType } from "react-native";

const AMARYLLIS_IMAGE = require("../../assets/plant/amaryllis.png") as ImageSourcePropType;
const SUNDROP_IMAGE = require("../../assets/plant/sundrop.png") as ImageSourcePropType;
const TULIP_IMAGE = require("../../assets/plant/tulip.png") as ImageSourcePropType;
const SUNNY_FLOWER_IMAGE = require("../../assets/plant/sunny-flower.png") as ImageSourcePropType;
const ROSE_IMAGE = require("../../assets/plant/rose.png") as ImageSourcePropType;
const CARNATION_IMAGE = require("../../assets/plant/carnation.png") as ImageSourcePropType;
const DAY_DAISY_IMAGE = require("../../assets/plant/day-daisy.png") as ImageSourcePropType;
const HYDRANGEA_IMAGE = require("../../assets/plant/hydrangea.png") as ImageSourcePropType;
const ICY_IRIS_IMAGE = require("../../assets/plant/icy-iris.png") as ImageSourcePropType;

export type Rarity = "common" | "uncommon" | "rare";

/** Coerce stored / remote strings (including removed tiers) into `Rarity`. */
export function normalizeRarity(raw: string): Rarity {
  const s = String(raw).toLowerCase();
  if (s === "common" || s === "uncommon" || s === "rare") return s;
  if (s === "epic" || s === "legendary") return "rare";
  return "common";
}

/**
 * Tier overrides for specific species (ignores stored / rolled tier for display & sync mapping).
 * - Purple Tulip (`tulip`): always common.
 * - Sunny Flower (`sunflower`): always uncommon.
 */
export function resolvedFlowerRarity(typeId: string, rarity: Rarity): Rarity {
  const id = String(typeId ?? "")
    .trim()
    .toLowerCase();
  if (id === "tulip") return "common";
  if (id === "sunflower") return "uncommon";
  return rarity;
}

export type FlowerType = {
  id: string;
  name: string;
  emoji: string;
  unlockStreak: number;
  image?: ImageSourcePropType;
  /** When set, this type is only eligible after a bloom rolls this rarity (before tulip tier override). */
  onlyAtRarity?: Rarity;
};

export const FLOWER_TYPES: FlowerType[] = [
  { id: "amaryllis", name: "Amaryllis", emoji: "\u{1F33C}", unlockStreak: 0, image: AMARYLLIS_IMAGE },
  /** `id` kept for existing synced rows; custom art replaces former Day Daisy. */
  { id: "daisy", name: "Rose", emoji: "\u{1F339}", unlockStreak: 0, image: ROSE_IMAGE },
  { id: "day_daisy", name: "Day Daisy", emoji: "\u{1F33C}", unlockStreak: 0, image: DAY_DAISY_IMAGE },
  { id: "tulip", name: "Purple Tulip", emoji: "\u{1F337}", unlockStreak: 0, image: TULIP_IMAGE },
  { id: "sunflower", name: "Sunny Flower", emoji: "\u{1F33B}", unlockStreak: 0, image: SUNNY_FLOWER_IMAGE },
  /** `id` kept for existing synced rows; uncommon-tier pool only (see `onlyAtRarity`). */
  {
    id: "hibiscus",
    name: "Carnation",
    emoji: "\u{1F338}",
    unlockStreak: 0,
    image: CARNATION_IMAGE,
    onlyAtRarity: "uncommon",
  },
  /** Custom art replaces former lotus — `id` kept for existing synced rows. */
  { id: "lotus", name: "SunDrop Flower", emoji: "\u{1FAB7}", unlockStreak: 0, image: SUNDROP_IMAGE },
  {
    id: "hydrangea",
    name: "Hydrangea",
    emoji: "\u{1F490}",
    unlockStreak: 0,
    image: HYDRANGEA_IMAGE,
    onlyAtRarity: "rare",
  },
  {
    id: "icy_iris",
    name: "Icy Iris",
    emoji: "\u{1F33A}",
    unlockStreak: 0,
    image: ICY_IRIS_IMAGE,
    onlyAtRarity: "uncommon",
  },
];

const RARITY_ORDER: Rarity[] = ["common", "uncommon", "rare"];

function rollRarity(streak: number): Rarity {
  const u = Math.random();
  let floor: Rarity = "common";
  if (streak >= 21) floor = "rare";
  else if (streak >= 7) floor = "uncommon";
  else if (streak >= 3) floor = "uncommon";

  /** Three rolled tiers: common 5/10, uncommon 3/10, rare 2/10. */
  let pick: Rarity;
  if (u < 0.5) pick = "common";
  else if (u < 0.8) pick = "uncommon";
  else pick = "rare";

  const fi = RARITY_ORDER.indexOf(floor);
  const pi = RARITY_ORDER.indexOf(pick);
  return pi < fi ? floor : pick;
}

function unlockedTypes(maxStreak: number): FlowerType[] {
  return FLOWER_TYPES.filter((t) => t.unlockStreak <= maxStreak);
}

export function flowerTypeFromId(typeId: string): FlowerType | undefined {
  return FLOWER_TYPES.find((t) => t.id === typeId);
}

export type EarnedFlower = {
  id: string;
  dayKey: string;
  roundIndex: 1 | 2;
  typeId: string;
  name: string;
  emoji: string;
  rarity: Rarity;
  earnedAt: string;
};

/** Display name for a flower emoji from the catalog; use when only emoji is known (e.g. previews). */
export function displayNameForFlowerEmoji(emoji: string): string {
  const t = FLOWER_TYPES.find((x) => x.emoji === emoji);
  return t?.name ?? "Wildflower";
}

/** Catalog entry for an emoji, if any. */
export function flowerTypeFromEmoji(emoji: string): FlowerType | undefined {
  return FLOWER_TYPES.find((x) => x.emoji === emoji);
}

export function rollFlowerForBloom(maxStreakEver: number): Omit<
  EarnedFlower,
  "id" | "dayKey" | "roundIndex" | "earnedAt"
> & { typeId: string; name: string; emoji: string; rarity: Rarity } {
  const rolledRarity = rollRarity(maxStreakEver);
  const basePool = unlockedTypes(maxStreakEver);
  let pool = basePool.filter((t) => !t.onlyAtRarity || t.onlyAtRarity === rolledRarity);
  if (pool.length === 0) pool = basePool;
  const type = pool[Math.floor(Math.random() * pool.length)]!;
  const rarity = resolvedFlowerRarity(type.id, rolledRarity);
  return {
    typeId: type.id,
    name: type.name,
    emoji: type.emoji,
    rarity,
  };
}

export function rarityScore(r: Rarity): number {
  switch (r) {
    case "common":
      return 1;
    case "uncommon":
      return 2;
    case "rare":
      return 3;
  }
}
