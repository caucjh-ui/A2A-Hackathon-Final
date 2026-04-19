import { useMemo } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EarnedFlowerMedia } from "../../src/components/EarnedFlowerMedia";
import { WireframeHeader } from "../../src/components/WireframeHeader";
import { rarityScore, resolvedFlowerRarity } from "../../src/domain/flowers";
import type { EarnedFlower } from "../../src/domain/flowers";
import { playfulFontFamily } from "../../src/theme/fonts";
import { useGardenStore } from "../../src/store/gardenStore";
import { Brainstorm as B } from "../../src/theme/brainstorm";

/** Extra plots beyond current `FLOWER_TYPES` so rare / seasonal blooms have room. */
const SLOT_COUNT = 16;

export default function GardenScreen() {
  const { width: screenW } = useWindowDimensions();
  const earned = useGardenStore((s) => s.earnedFlowers);
  const fontFamily = playfulFontFamily();

  /** Wider than `spaceLg` so cards sit farther from the screen edge. */
  const horizontalGutter = B.spaceXl + B.spaceMd;
  const innerWidth = screenW - horizontalGutter * 2;
  const gridGap = B.spaceXl + B.spaceLg;
  const halfRow = Math.floor((innerWidth - gridGap) / 2);
  const maxCell = Math.max(1, halfRow);
  const cellSize = Math.min(maxCell, Math.max(32, Math.max(68, halfRow - 60) - 100));
  const baseEmoji = Math.round(cellSize * 0.54);
  const emojiSize = Math.min(246, Math.max(60, baseEmoji) + 150);

  const sorted = useMemo(
    () =>
      [...earned].sort(
        (a, b) =>
          rarityScore(resolvedFlowerRarity(b.typeId, b.rarity)) -
            rarityScore(resolvedFlowerRarity(a.typeId, a.rarity)) || b.dayKey.localeCompare(a.dayKey),
      ),
    [earned],
  );

  const slots: (EarnedFlower | null)[] = useMemo(() => {
    const row: (EarnedFlower | null)[] = [];
    for (let i = 0; i < SLOT_COUNT; i++) {
      row.push(sorted[i] ?? null);
    }
    return row;
  }, [sorted]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: B.canvas }} edges={["top", "bottom"]}>
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: horizontalGutter, paddingTop: B.spaceMd }}>
          <WireframeHeader title="My Garden" />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: horizontalGutter,
            paddingTop: B.spaceMd,
            paddingBottom: B.spaceXl * 2,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={{
              alignSelf: "center",
              width: cellSize * 2 + gridGap,
              flexDirection: "row",
              flexWrap: "wrap",
              gap: gridGap,
              justifyContent: "flex-start",
            }}
          >
            {slots.map((flower, index) => (
              <View
                key={flower?.id ?? `empty-${index}`}
                style={{
                  width: cellSize,
                  height: cellSize,
                  borderRadius: B.radiusLg,
                  backgroundColor: B.surface,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingVertical: B.spaceSm,
                  paddingHorizontal: B.spaceXs,
                  overflow: "visible",
                  ...B.shadowCard,
                }}
              >
                {flower ? (
                  <>
                    <EarnedFlowerMedia typeId={flower.typeId} emoji={flower.emoji} size={emojiSize} accessibilityLabel={flower.name} />
                    <Text
                      style={{
                        marginTop: 16,
                        fontSize: 22,
                        lineHeight: 28,
                        fontWeight: "700",
                        color: B.text,
                        textAlign: "center",
                        paddingHorizontal: B.spaceXs,
                        ...(fontFamily ? { fontFamily } : {}),
                      }}
                      numberOfLines={2}
                    >
                      {flower.name}
                    </Text>
                    <Text
                      style={{
                        marginTop: 8,
                        fontSize: 18,
                        lineHeight: 24,
                        fontWeight: "400",
                        color: B.textMuted,
                        textTransform: "capitalize",
                        textAlign: "center",
                        ...(fontFamily ? { fontFamily } : {}),
                      }}
                    >
                      {resolvedFlowerRarity(flower.typeId, flower.rarity)}
                    </Text>
                  </>
                ) : (
                  <Text style={{ color: B.textSubtle, fontSize: 13, ...(fontFamily ? { fontFamily } : {}) }}> </Text>
                )}
              </View>
            ))}
          </View>

          {earned.length === 0 ? (
            <Text
              style={{
                marginTop: B.spaceXl,
                textAlign: "center",
                color: B.textSubtle,
                fontSize: 15,
                ...(fontFamily ? { fontFamily } : {}),
              }}
            >
              Complete tasks to fill your garden plots.
            </Text>
          ) : null}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
