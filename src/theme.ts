/** Tokens de la maquette GymLog (390x844, thème sombre, accent vert citron). */

export const colors = {
  bg: '#0b0b0f',
  surface: '#16161d',
  surfaceHigh: '#26262f',
  separator: '#1d1d26',
  tabBar: '#0f0f14',
  text: '#f4f4f5',
  textMuted: '#a1a1aa',
  accent: '#a3e635',
  onAccent: '#0b0b0f',
  danger: '#ef4444',
} as const;

export const radius = {
  card: 18,
  button: 16,
  buttonSm: 12,
  field: 10,
} as const;

export const spacing = {
  screenX: 20,
  screenTop: 56,
  gap: 20,
  cardGap: 12,
} as const;

/** Hauteur minimale d'une zone tactile (accessibilité). */
export const hitSize = 44;

export const fonts = {
  /** Titres */
  display: 'SpaceGrotesk_700Bold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const type = {
  h1: { fontFamily: fonts.display, fontSize: 32, letterSpacing: -0.5, color: colors.text },
  h2: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: 0.4, color: colors.textMuted },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 18, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.text },
  bodyMuted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  label: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  caption: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  tab: { fontFamily: fonts.semibold, fontSize: 11 },
} as const;
