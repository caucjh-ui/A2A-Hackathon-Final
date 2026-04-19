import { useMemo } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { rarityScore, resolvedFlowerRarity } from "../domain/flowers";
import type { EarnedFlower } from "../domain/flowers";
import { EarnedFlowerMedia } from "./EarnedFlowerMedia";
import { playfulFontFamily } from "../theme/fonts";
import { Brainstorm as B } from "../theme/brainstorm";

const POPUP_WIDTH_SHRINK = 400;
const POPUP_MIN_WIDTH = 200;

type Props = {
  visible: boolean;
  title: string;
  flowers: EarnedFlower[];
  loading?: boolean;
  /** Shown when showing offline preview instead of live cloud data. */
  previewNote?: string | null;
  onClose: () => void;
};

export function FriendGardenModal({ visible, title, flowers, loading, previewNote, onClose }: Props) {
  const { width: windowW } = useWindowDimensions();
  const fontFamily = playfulFontFamily();
  const cardWidth = Math.max(POPUP_MIN_WIDTH, windowW - B.spaceLg * 2 - POPUP_WIDTH_SHRINK);
  const sorted = useMemo(
    () =>
      [...flowers].sort((a, b) => {
        const rb = resolvedFlowerRarity(b.typeId, b.rarity);
        const ra = resolvedFlowerRarity(a.typeId, a.rarity);
        return rarityScore(rb) - rarityScore(ra) || b.dayKey.localeCompare(a.dayKey);
      }),
    [flowers],
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "center" }}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.45)" }]} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <View style={{ width: cardWidth, maxWidth: "100%", alignSelf: "center", maxHeight: "82%" }} pointerEvents="box-none">
          <View
            style={{
              backgroundColor: B.surface,
              borderRadius: B.radiusXl,
              padding: B.spaceLg,
              ...B.shadowCard,
            }}
          >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: B.spaceMd }}>
            <Text
              style={{
                flex: 1,
                fontSize: 18,
                fontWeight: "800",
                color: B.text,
                ...(fontFamily ? { fontFamily } : {}),
              }}
              numberOfLines={2}
            >
              {title}
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={{ color: B.accent, fontWeight: "800", fontSize: 16, ...(fontFamily ? { fontFamily } : {}) }}>Done</Text>
            </Pressable>
          </View>

          {previewNote ? (
            <Text
              style={{
                fontSize: 12,
                color: B.textMuted,
                marginBottom: B.spaceSm,
                ...(fontFamily ? { fontFamily } : {}),
              }}
            >
              {previewNote}
            </Text>
          ) : null}

          {loading ? (
            <View style={{ paddingVertical: B.spaceXl, alignItems: "center" }}>
              <ActivityIndicator color={B.accent} />
              <Text style={{ marginTop: B.spaceSm, color: B.textMuted, fontSize: 13, ...(fontFamily ? { fontFamily } : {}) }}>
                Loading garden…
              </Text>
            </View>
          ) : sorted.length === 0 ? (
            <Text style={{ color: B.textSubtle, fontSize: 15, ...(fontFamily ? { fontFamily } : {}) }}>
              No blooms in this garden yet.
            </Text>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: B.spaceSm }}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: B.spaceSm }}>
                {sorted.map((f) => (
                  <View
                    key={f.id}
                    style={{
                      width: "48%",
                      minWidth: 120,
                      padding: B.spaceMd,
                      borderRadius: B.radiusLg,
                      backgroundColor: B.surfaceAccent,
                      borderWidth: 1,
                      borderColor: B.border,
                      alignItems: "center",
                    }}
                  >
                    <EarnedFlowerMedia typeId={f.typeId} emoji={f.emoji} size={40} accessibilityLabel={f.name} />
                    <Text
                      style={{
                        marginTop: B.spaceXs,
                        fontSize: 13,
                        fontWeight: "700",
                        color: B.text,
                        textAlign: "center",
                        ...(fontFamily ? { fontFamily } : {}),
                      }}
                      numberOfLines={2}
                    >
                      {f.name}
                    </Text>
                    <Text
                      style={{
                        marginTop: 4,
                        fontSize: 11,
                        fontWeight: "600",
                        color: B.textMuted,
                        textTransform: "capitalize",
                        ...(fontFamily ? { fontFamily } : {}),
                      }}
                    >
                      {resolvedFlowerRarity(f.typeId, f.rarity)}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          )}
          </View>
        </View>
      </View>
    </Modal>
  );
}
