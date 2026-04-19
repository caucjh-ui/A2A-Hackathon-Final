import { Image, Text, View, type ViewStyle } from "react-native";

import { displayNameForFlowerEmoji } from "../domain/flowers";
import type { EarnedFlower } from "../domain/flowers";
import type { PlantStage } from "../domain/plant";
import { Brainstorm as B } from "../theme/brainstorm";
import { STAGE_LABELS } from "../domain/plant";
import { EarnedFlowerMedia } from "./EarnedFlowerMedia";

export type BloomFlowerDisplay = Pick<EarnedFlower, "typeId" | "emoji" | "name">;

const SEED_IMAGE = require("../../assets/plant/seed.png");
const SPROUT_IMAGE = require("../../assets/plant/sprout.png");
const STEM_IMAGE = require("../../assets/plant/stem.png");
const LEAVES_IMAGE = require("../../assets/plant/leaves.png");
const BUD_IMAGE = require("../../assets/plant/bud.png");

const STAGE_EMOJI: Record<PlantStage, string> = {
  /** Fallback only; stage 0 renders `SEED_IMAGE` instead. */
  0: "·",
  /** Fallback only; stage 1 renders `SPROUT_IMAGE` instead. */
  1: "🌱",
  /** Fallback only; stage 2 renders `STEM_IMAGE` instead. */
  2: "🌿",
  /** Fallback only; stage 3 renders `LEAVES_IMAGE` instead. */
  3: "🪴",
  /** Fallback only; stage 4 renders `BUD_IMAGE` instead. */
  4: "🌷",
  5: "🌸",
};

type Props = {
  stage: PlantStage;
  size?: "sm" | "md" | "lg";
  label?: string;
  fullBloom?: boolean;
  /** When set with `fullBloom`, shows this earned flower instead of generic 🌺 + catalog caption. */
  bloomFlower?: BloomFlowerDisplay | null;
  /** With `size="sm"`, full column width and fixed height (dp) for strip tiles. */
  stripSlotHeight?: number;
};

export function PlantVisual({ stage, size = "md", label, fullBloom, bloomFlower, stripSlotHeight }: Props) {
  const scale = size === "lg" ? 1.35 : size === "sm" ? 0.85 : 1;
  const earned = Boolean(fullBloom && bloomFlower);
  const emoji = earned ? bloomFlower!.emoji : fullBloom ? "🌺" : STAGE_EMOJI[stage];
  const fontSize = Math.round(56 * scale);
  const showSeedArt = !earned && !fullBloom && stage === 0;
  const showSproutArt = !earned && !fullBloom && stage === 1;
  const showStemArt = !earned && !fullBloom && stage === 2;
  const showLeavesArt = !earned && !fullBloom && stage === 3;
  const showBudArt = !earned && !fullBloom && stage === 4;
  /** Custom phase artwork (seed → bud); +40dp vs prior emoji-scale box for To-Do visibility. */
  const phaseArtPx = Math.round(fontSize * 1.15) + 40;
  const caption = earned
    ? bloomFlower!.name
    : fullBloom
      ? displayNameForFlowerEmoji(emoji)
      : STAGE_LABELS[stage];

  const stripTile = stripSlotHeight != null && size === "sm";
  const wrap: ViewStyle = {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: size === "sm" ? 6 : 12,
    paddingHorizontal: size === "sm" ? 8 : 14,
    borderRadius: B.radiusLg,
    backgroundColor: B.plantSurface,
    borderWidth: 1,
    borderColor: B.plantBorder,
    ...(stripTile
      ? { width: "100%", height: stripSlotHeight, minWidth: 0, alignSelf: "stretch" }
      : { minWidth: size === "lg" ? 200 : size === "sm" ? 120 : 160 }),
  };

  return (
    <View style={wrap}>
      {showSeedArt ? (
        <Image
          source={SEED_IMAGE}
          style={{ width: phaseArtPx, height: phaseArtPx, resizeMode: "contain" }}
          accessibilityLabel="Seed"
        />
      ) : showSproutArt ? (
        <Image
          source={SPROUT_IMAGE}
          style={{ width: phaseArtPx, height: phaseArtPx, resizeMode: "contain" }}
          accessibilityLabel="Sprout"
        />
      ) : showStemArt ? (
        <Image
          source={STEM_IMAGE}
          style={{ width: phaseArtPx, height: phaseArtPx, resizeMode: "contain" }}
          accessibilityLabel="Stem"
        />
      ) : showLeavesArt ? (
        <Image
          source={LEAVES_IMAGE}
          style={{ width: phaseArtPx, height: phaseArtPx, resizeMode: "contain" }}
          accessibilityLabel="Leaves"
        />
      ) : showBudArt ? (
        <Image
          source={BUD_IMAGE}
          style={{ width: phaseArtPx, height: phaseArtPx, resizeMode: "contain" }}
          accessibilityLabel="Bud"
        />
      ) : earned ? (
        <EarnedFlowerMedia typeId={bloomFlower!.typeId} emoji={bloomFlower!.emoji} size={fontSize} accessibilityLabel={bloomFlower!.name} />
      ) : (
        <Text style={{ fontSize, lineHeight: fontSize + 4 }}>{emoji}</Text>
      )}
      <Text
        style={{ marginTop: 4, fontSize: size === "sm" ? 12 : 14, color: B.text, fontWeight: "600", textAlign: "center" }}
        numberOfLines={2}
      >
        {label ?? caption}
      </Text>
    </View>
  );
}
