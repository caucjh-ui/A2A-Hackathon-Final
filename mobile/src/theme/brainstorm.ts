/**
 * Visual tokens: sage “garden wireframe” palette + shared spacing/shadows.
 * Tweak hex/radius values here to match Figma Dev Mode when you have exact specs.
 */
export const Brainstorm = {
  /** Pale mint page background (wireframe). */
  canvas: "#EEF5EE",
  surface: "#FFFFFF",
  surfaceMuted: "#F4F4F5",
  surfaceAccent: "#E3EFE3",
  border: "#D4E4D4",
  borderStrong: "#B8D0B8",
  text: "#1C1C1C",
  textMuted: "#4A5C4A",
  textSubtle: "#6B7F6B",
  /** Primary actions / active tab. */
  accent: "#2F5F3A",
  accentPressed: "#244A2E",
  onAccent: "#FFFFFF",
  plant: "#2F5F3A",
  /** Light sage panel behind plant / flower emoji cards (muted, not mint). */
  plantSurface: "#E8F0E8",
  plantBorder: "#C8DCC8",
  danger: "#B91C1C",
  /** Title pill + tab bar (sage). */
  headerSage: "#C5DCC5",
  headerSageText: "#1E3A24",
  tabBar: "#C5DCC5",
  tabActive: "#1E3A24",
  tabInactive: "#5A7A5E",
  radiusXl: 24,
  radiusLg: 20,
  radiusMd: 14,
  radiusSm: 10,
  spaceXs: 6,
  spaceSm: 10,
  spaceMd: 14,
  spaceLg: 18,
  spaceXl: 24,
  shadowCard: {
    shadowColor: "#1E3A24",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  shadowSoft: {
    shadowColor: "#1E3A24",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
} as const;
