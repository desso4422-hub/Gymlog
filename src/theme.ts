/** Tokens du design Fonte (390x844, thème sombre, accent ambre). */

export const colors = {
  bg: '#0E0F11',
  surface: '#17191D',
  /** Champs de saisie et boutons secondaires. */
  surfaceHigh: '#1F2228',
  /** Contours des cartes et séparateurs. */
  separator: '#2A2E35',
  tabBar: '#0E0F11',
  text: '#F4F1EA',
  textMuted: '#9AA0AB',
  /** Actions et états actifs. */
  accent: '#FF9F1C',
  onAccent: '#1A1204',
  /** Réservé aux validations et aux records. */
  ok: '#34D399',
  onOk: '#04231A',
  danger: '#ef4444',
} as const;

export const radius = {
  card: 16,
  cardLg: 24,
  button: 16,
  buttonSm: 12,
  field: 10,
  /** Pilules : chips et pastilles. */
  pill: 999,
} as const;

export const spacing = {
  screenX: 20,
  screenTop: 56,
  gap: 20,
  cardGap: 12,
} as const;

/** Hauteur minimale d'une zone tactile (accessibilité). */
export const hitSize = 48;

export const fonts = {
  /** Titres et chiffres. Condensée : large à l'œil, étroite en largeur. */
  display: 'BarlowCondensed_700Bold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const type = {
  h1: { fontFamily: fonts.display, fontSize: 36, letterSpacing: 0, color: colors.text },
  h2: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1, color: colors.textMuted },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 18, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.text },
  bodyMuted: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textMuted },
  label: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  caption: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  /** Chiffres : toujours en condensée, comme la maquette. */
  num: { fontFamily: fonts.display, fontSize: 26, color: colors.text },
  tab: { fontFamily: fonts.semibold, fontSize: 12 },
} as const;
