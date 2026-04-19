import { Image, Text } from "react-native";

import { flowerTypeFromId } from "../domain/flowers";

type Props = {
  typeId: string;
  emoji: string;
  size: number;
  accessibilityLabel?: string;
};

export function EarnedFlowerMedia({ typeId, emoji, size, accessibilityLabel }: Props) {
  const art = flowerTypeFromId(typeId)?.image;
  if (art) {
    return (
      <Image
        source={art}
        style={{ width: size, height: size, resizeMode: "contain" }}
        accessibilityLabel={accessibilityLabel}
      />
    );
  }
  return (
    <Text style={{ fontSize: size, lineHeight: size + 4 }} accessibilityLabel={accessibilityLabel}>
      {emoji}
    </Text>
  );
}
