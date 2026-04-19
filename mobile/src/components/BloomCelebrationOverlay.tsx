import { useEffect, useMemo } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { playfulFontFamily } from "../theme/fonts";
import { Brainstorm as B } from "../theme/brainstorm";
import type { BloomCelebration } from "../store/gardenStore";
import { EarnedFlowerMedia } from "./EarnedFlowerMedia";

const PETAL_COLORS = ["#fce7f3", "#fbcfe8", "#f9a8d4", "#fda4af", "#fda5c4", "#fecdd3"];

type PetalProps = {
  index: number;
  screenW: number;
  screenH: number;
};

function PetalShape({ color, size }: { color: string; size: number }) {
  const w = size;
  const h = size * 1.35;
  return (
    <Svg width={w} height={h} viewBox="0 0 12 16">
      <Path
        d="M6 0.5 C10.8 4.2 10.8 11.5 6 15.5 C1.2 11.5 1.2 4.2 6 0.5 Z"
        fill={color}
        opacity={0.92}
      />
    </Svg>
  );
}

function FallingPetal({ index, screenW, screenH }: PetalProps) {
  const progress = useSharedValue(0);

  const { startX, delay, duration, drift, spin, color, size } = useMemo(() => {
    const r1 = ((index * 7919 + 13) % 1000) / 1000;
    const r2 = ((index * 9973 + 7) % 1000) / 1000;
    const r3 = ((index * 6151 + 3) % 1000) / 1000;
    return {
      startX: r1 * Math.max(screenW - 16, 40),
      delay: (index * 41) % 1100,
      duration: 2400 + r2 * 2200,
      drift: (r1 - 0.5) * 72,
      spin: r3 > 0.48 ? 1 : -1,
      color: PETAL_COLORS[index % PETAL_COLORS.length]!,
      size: 7 + (index % 5),
    };
  }, [index, screenW]);

  useEffect(() => {
    progress.value = 0;
    progress.value = withDelay(
      delay,
      withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }),
    );
  }, [delay, duration]);

  const style = useAnimatedStyle(() => {
    const t = progress.value;
    const y = t * (screenH + 100) - 40;
    const x = startX + Math.sin(t * Math.PI * 2.8) * drift;
    const rot = t * spin * Math.PI * 2.2;
    return {
      position: "absolute",
      left: 0,
      top: 0,
      transform: [{ translateX: x }, { translateY: y }, { rotate: `${rot}rad` }],
      opacity: interpolate(t, [0, 0.06, 0.88, 1], [0, 1, 0.9, 0.75]),
    };
  });

  return (
    <Animated.View style={style} pointerEvents="none">
      <PetalShape color={color} size={size} />
    </Animated.View>
  );
}

type Props = {
  celebration: BloomCelebration | null;
  onDismiss: () => void;
};

export function BloomCelebrationOverlay({ celebration, onDismiss }: Props) {
  const { width, height } = useWindowDimensions();
  const fontFamily = playfulFontFamily();
  const visible = celebration !== null;
  const horizontalPad = B.spaceLg * 2;
  /** ~800pt narrower than full bleed; clamped so small screens stay readable. */
  const cardMaxWidth = Math.max(280, width - horizontalPad - 800);

  useEffect(() => {
    if (!visible || Platform.OS !== "web") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible, onDismiss]);

  useEffect(() => {
    if (!celebration) return;
    const t = setTimeout(onDismiss, 10_000);
    return () => clearTimeout(t);
  }, [celebration, onDismiss]);

  const petalCount = 44;
  const subtitle =
    celebration?.roundIndex === 2
      ? "Second bloom of the day — your garden is glowing."
      : "You finished every task and brought a new flower to bloom.";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={{ flex: 1, backgroundColor: "rgba(44, 36, 40, 0.42)" }}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss celebration"
        />
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents="box-none"
          key={celebration ? `${celebration.name}-${celebration.roundIndex}` : "none"}
        >
          {visible
            ? Array.from({ length: petalCount }, (_, i) => (
                <FallingPetal key={i} index={i} screenW={width} screenH={height} />
              ))
            : null}
        </View>
        <View
          pointerEvents="box-none"
          style={{
            ...StyleSheet.absoluteFillObject,
            justifyContent: "center",
            paddingHorizontal: B.spaceLg,
          }}
        >
          <View
            style={{
              alignSelf: "center",
              width: "100%",
              maxWidth: cardMaxWidth,
              backgroundColor: B.surface,
              borderRadius: B.radiusXl,
              padding: B.spaceXl,
              borderWidth: 2,
              borderColor: B.borderStrong,
              ...B.shadowCard,
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "800",
                color: B.accent,
                letterSpacing: 0.6,
                textTransform: "uppercase",
                textAlign: "center",
                ...(fontFamily ? { fontFamily } : {}),
              }}
            >
              Full bloom
            </Text>
            <Text
              style={{
                marginTop: B.spaceSm,
                fontSize: 22,
                fontWeight: "800",
                color: B.text,
                textAlign: "center",
                ...(fontFamily ? { fontFamily } : {}),
              }}
            >
              Congratulations!
            </Text>
            {celebration ? (
              <View style={{ marginTop: B.spaceMd, alignItems: "center" }}>
                <EarnedFlowerMedia typeId={celebration.typeId} emoji={celebration.emoji} size={72} accessibilityLabel={celebration.name} />
              </View>
            ) : null}
            {celebration ? (
              <Text
                style={{
                  marginTop: B.spaceXs,
                  fontSize: 18,
                  fontWeight: "700",
                  color: B.text,
                  textAlign: "center",
                  ...(fontFamily ? { fontFamily } : {}),
                }}
              >
                {celebration.name}
              </Text>
            ) : null}
            <Text
              style={{
                marginTop: B.spaceMd,
                fontSize: 15,
                color: B.textMuted,
                lineHeight: 22,
                textAlign: "center",
                ...(fontFamily ? { fontFamily } : {}),
              }}
            >
              {subtitle}
            </Text>
            <Pressable
              onPress={onDismiss}
              style={{
                marginTop: B.spaceLg,
                alignSelf: "center",
                backgroundColor: B.accent,
                borderRadius: B.radiusMd,
                paddingHorizontal: B.spaceLg,
                paddingVertical: 12,
              }}
              accessibilityRole="button"
              accessibilityLabel="Continue"
            >
              <Text style={{ color: B.onAccent, fontWeight: "800", fontSize: 16, textAlign: "center" }}>Continue</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
