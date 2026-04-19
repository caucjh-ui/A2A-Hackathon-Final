import { useEffect, useRef } from "react";
import { Animated, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Brainstorm as B } from "../theme/brainstorm";

type Props = {
  message: string | null;
  onDismiss: () => void;
};

function parseToast(message: string): { headline: string | null; body: string } {
  const parts = message.split("\n\n");
  if (parts.length >= 2 && parts[0]!.trim().length > 0) {
    return { headline: parts[0]!.trim(), body: parts.slice(1).join("\n\n").trim() };
  }
  return { headline: null, body: message.trim() };
}

export function ToastBanner({ message, onDismiss }: Props) {
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    if (!message) return;

    opacity.setValue(0);
    translateY.setValue(16);
    scale.setValue(0.94);

    const anim = Animated.sequence([
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.spring(translateY, {
          toValue: 0,
          friction: 8,
          tension: 120,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 8,
          tension: 120,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(2800),
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 240, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 10, duration: 240, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 0.97, duration: 240, useNativeDriver: true }),
      ]),
    ]);

    anim.start(({ finished }) => {
      if (finished) onDismiss();
    });

    return () => {
      anim.stop();
    };
  }, [message, onDismiss, opacity, translateY, scale]);

  if (!message) return null;

  const { headline, body } = parseToast(message);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        opacity,
        transform: [{ translateY }, { scale }],
        position: "absolute",
        left: 16,
        right: 16,
        bottom: Math.max(insets.bottom, 10) + 12,
        zIndex: 50,
      }}
    >
      <View
        style={{
          backgroundColor: B.surface,
          paddingVertical: 14,
          paddingHorizontal: 16,
          borderRadius: B.radiusLg,
          borderWidth: 1,
          borderColor: B.borderStrong,
          ...B.shadowCard,
        }}
      >
        {headline ? (
          <>
            <Text
              style={{
                color: B.accent,
                fontSize: 15,
                fontWeight: "800",
                textAlign: "center",
                marginBottom: 6,
              }}
            >
              {headline}
            </Text>
            <Text style={{ color: B.textMuted, fontSize: 14, lineHeight: 20, textAlign: "center" }}>{body}</Text>
          </>
        ) : (
          <Text style={{ color: B.text, fontSize: 14, lineHeight: 20, textAlign: "center" }}>{body}</Text>
        )}
      </View>
    </Animated.View>
  );
}
