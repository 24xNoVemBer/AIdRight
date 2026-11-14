/**
 * Native design tokens for First AIde V2.
 * Keep this file platform- and dependency-free; font files are not bundled yet.
 */

export const colors = {
  brand: "#0A7C6D", // Deepened from #0F9D8A for WCAG AA >= 4.5:1 text contrast against white (5.10:1 unrounded) while preserving 172° brand hue fidelity
  brandLight: "#E6F6F3",
  brandPill: "#DCFCE7",
  brandPillText: "#15803D",
  positive: "#22C55E",
  warning: "#F59E0B",
  warningLight: "#FEF3C7",
  warningDark: "#B45309",
  safetyBg: "#FFF7ED",
  safetyBorder: "#FDBA74",
  safetyText: "#9A3412",
  fatal: "#EF4444",
  training: "#0B1220",
  menu: "#F7FAF9",
  white: "#FFFFFF",
  ink: "#0F172A",
  muted: "#64748B",
  line: "#E2E8F0",
  disabled: "#98A5A2",
  onDark: "#F7FAF9",
  glowGreen: "#86EFAC",
  glowYellow: "#FCD34D",
  darkCard: "rgba(15, 23, 42, 0.75)",
  darkBorder: "rgba(255, 255, 255, 0.15)",
  soonBg: "#F1F5F9",
  soonText: "#475569", // Adjusted from #64748B for WCAG AA >= 4.5:1 contrast against soonBg #F1F5F9 (6.92:1 unrounded)
  fatalScreen: "#DC2626",
  fatalScreenDark: "#7F1D1D",
  fatalCardBg: "#FEF2F2",
  fatalCardBorder: "#FECACA",
  fatalCardText: "#B91C1C",
  trackingBg: "#B45309",
  trackingBgDark: "#78350F",
  recoveredBg: "#15803D",
  recoveredBgDark: "#14532D",
  successCardBg: "#F0FDF4",
  successCardBorder: "#BBF7D0",
  cyanAccent: "#22D3EE",
  gaugeTrack: "#334155",
} as const;

/** Four-point base spacing; values are density-independent points. */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24, // Authoritative Figma horizontal padding (390 - 24*2 = 342)
  xxl: 32,
  xxxl: 40,
  display: 48,
} as const;

export const radii = {
  small: 8,
  control: 12,
  button: 16, // Figma action buttons rounded-16px
  card: 20,   // Figma containers rounded-20px
  panel: 20,  // Landscape HUD and overlay panels
  safety: 16, // Figma safety box rounded-16px
  stepBadge: 14, // Figma 48x48 step badge rounded-14px
  iconBox: 20, // Figma 64x64 icon box rounded-20px
  logoBox: 22, // Figma 72x72 logo box rounded-22px
  round: 999,
} as const;

/**
 * Be Vietnam Pro is the intended face when a licensed local font asset is added.
 * Until then use the native platform system face (iOS San Francisco / Android
 * Roboto); do not reference the unavailable font in rendered components.
 */
export const typography = {
  fontFamily: {
    preferred: "Be Vietnam Pro",
    system: "System",
  },
  menuTitle: 34,      // UI01 Heading 1: 34px
  screenTitle: 28,    // UI02, UI02b, UI03, UI04 Heading 1: 28px
  menuHeading: 20,    // Subheading: 20px
  cardHeading: 16,    // Card header: 16px
  bodyLg: 17,         // UI01 subtitle / CTA button: 17px
  body: 16,           // Standard body: 16px
  bodySmall: 14,      // Secondary descriptions / safety text: 14px
  stepLabel: 15,      // UI01 step label: 15px
  caption: 12,        // Tags & badges: 12px
  sessionTopBar: 20,
  sessionPrompt: 52,
  metricValue: 72,
  metricRate: 48,
  lineHeight: {
    menuTitle: 42,
    screenTitle: 36,
    menuHeading: 28,
    cardHeading: 24,
    bodyLg: 26,
    body: 24,
    bodySmall: 20,
    stepLabel: 22,
    caption: 16,
    sessionPrompt: 60,
  },
} as const;

/** Touch target minimum and landscape HUD proportions from the V2 direction. */
export const dimensions = {
  minimumTouchTarget: 48,
  primaryActionHeight: 56, // Figma buttons are h-56px
  secondaryActionHeight: 48,
  icon: 24,
  iconBox: 64, // Figma icon boxes are 64x64px
  logoBox: 72, // Figma logo box is 72x72px
  stepBadge: 48, // Figma step number badge is 48x48px
  landscapeReference: { width: 844, height: 390 },
  portraitReference: { width: 390, height: 844 },
} as const;
