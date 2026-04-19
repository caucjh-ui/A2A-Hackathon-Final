import { Platform } from "react-native";

/** Casual / hand-drawn–adjacent system fonts (no extra font packages). */
export function playfulFontFamily(): string | undefined {
  return Platform.select({
    ios: "Noteworthy",
    android: undefined,
    default: undefined,
  });
}
