import { Text, useWindowDimensions, View } from "react-native";

import { playfulFontFamily } from "../theme/fonts";
import { Brainstorm as B } from "../theme/brainstorm";

const TITLE_PILL_MIN = 400;

export function WireframeHeader({ title }: { title: string }) {
  const { width: windowW } = useWindowDimensions();
  const fontFamily = playfulFontFamily();
  const pillMinWidth = Math.min(TITLE_PILL_MIN, windowW - 32);

  return (
    <View style={{ alignItems: "center", marginBottom: B.spaceLg }}>
      <View
        style={{
          backgroundColor: B.headerSage,
          paddingVertical: 12,
          paddingHorizontal: B.spaceXl + B.spaceLg,
          minWidth: pillMinWidth,
          alignItems: "center",
          borderRadius: B.radiusLg,
          ...B.shadowSoft,
        }}
      >
        <Text
          style={{
            fontSize: 20,
            fontWeight: "700",
            color: B.headerSageText,
            ...(fontFamily ? { fontFamily } : {}),
          }}
        >
          {title}
        </Text>
      </View>
    </View>
  );
}
