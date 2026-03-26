// ═══════════════════════════════════════════════════════════════
// DIGITAL VAULT — Premium Dark Theme Design System
// ═══════════════════════════════════════════════════════════════

export const colors = {
  // ── Base Backgrounds ──────────────────────────────────────────
  background:    '#070711',   // Void black — deepest layer
  surface:       '#0D0D1A',   // Obsidian — card surfaces
  surfaceVariant:'#141428',   // Raised obsidian
  surfaceGlass:  '#141428CC', // Glass surface with alpha

  // ── Vault Gold — Primary brand ────────────────────────────────
  primary:       '#C8980A',   // Vault gold
  primaryLight:  '#E5B82A',   // Bright gold
  primaryDark:   '#9A7108',   // Deep gold
  primaryGlow:   '#C8980A33', // Gold ambient glow

  // ── Electric Blue — Action / Accent ──────────────────────────
  secondary:     '#3D7EFF',   // Electric blue
  secondaryLight:'#6FA3FF',
  secondaryGlow: '#3D7EFF33',

  // ── Semantic ─────────────────────────────────────────────────
  success:       '#00D4AA',   // Neon teal
  successGlow:   '#00D4AA25',
  warning:       '#FFB020',   // Amber
  warningGlow:   '#FFB02025',
  danger:        '#FF4757',   // Crimson
  dangerGlow:    '#FF475725',
  info:          '#4895EF',   // Cyan blue

  // ── Text ─────────────────────────────────────────────────────
  text:          '#EEF0FF',   // Soft white
  textSecondary: '#8890BB',   // Muted slate-blue
  textMuted:     '#4A4E6A',   // Dim text
  textGold:      '#C8980A',   // Gold text

  // ── Borders & Dividers ────────────────────────────────────────
  border:        '#1C1C35',   // Subtle border
  borderGlow:    '#3D7EFF44', // Glowing blue border
  borderGold:    '#C8980A44', // Glowing gold border

  // ── Utility ──────────────────────────────────────────────────
  white:         '#FFFFFF',
  black:         '#000000',
  overlay:       '#000000AA',
};

export const spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
};

export const typography = {
  // Display — splash/hero
  display:   { fontSize: 40, fontWeight: '800' as const, color: colors.text, letterSpacing: -1 },
  // Titles
  hero:      { fontSize: 32, fontWeight: '800' as const, color: colors.text, letterSpacing: -0.5 },
  h1:        { fontSize: 26, fontWeight: '700' as const, color: colors.text, letterSpacing: -0.3 },
  h2:        { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  h3:        { fontSize: 17, fontWeight: '600' as const, color: colors.text },
  h4:        { fontSize: 15, fontWeight: '600' as const, color: colors.text },
  // Body
  body:      { fontSize: 15, fontWeight: '400' as const, color: colors.text },
  bodySmall: { fontSize: 13, fontWeight: '400' as const, color: colors.textSecondary },
  // Labels
  label:     { fontSize: 12, fontWeight: '600' as const, color: colors.textSecondary, textTransform: 'uppercase' as const, letterSpacing: 1.2 },
  caption:   { fontSize: 11, fontWeight: '400' as const, color: colors.textMuted },
  // Monospace for codes/IDs
  mono:      { fontSize: 13, fontFamily: 'monospace' as const, color: colors.text },
};

export const radius = {
  xs:   6,
  sm:  10,
  md:  14,
  lg:  20,
  xl:  28,
  xxl: 36,
  full: 999,
};

// ── Shadows / Elevation ──────────────────────────────────────────
export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 6,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 8,
  }),
  goldGlow: {
    shadowColor: '#C8980A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  blueGlow: {
    shadowColor: '#3D7EFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
};

// ── Category Colors ───────────────────────────────────────────────
export const categoryColors: Record<string, string> = {
  // Original 7
  medical:     '#FF4757',
  financial:   '#00D4AA',
  property:    '#3D7EFF',
  personal:    '#9B59B6',
  legal:       '#C8980A',
  insurance:   '#00CEC9',
  other:       '#636E72',
  // Extended 8
  identity:    '#FF6B35',
  investments: '#A8E063',
  vehicle:     '#00B4D8',
  education:   '#BF5FFF',
  tax:         '#FF9F43',
  passwords:   '#FF3CAC',
  contacts:    '#48CAE4',
  wills:       '#E67E22',
};

// ── Diary / Secret Types ────────────────────────────────────────────
export const secretTypeConfig: Record<string, { emoji: string; label: string; color: string }> = {
  diary:   { emoji: '📔', label: 'Diary Entry', color: '#9B59B6' },
  secret:  { emoji: '🤫', label: 'Secret',      color: '#FF3CAC' },
  note:    { emoji: '📝', label: 'Note',         color: '#3D7EFF' },
  letter:  { emoji: '✉️', label: 'Letter',       color: '#C8980A' },
  thought: { emoji: '💭', label: 'Thought',      color: '#00D4AA' },
};

// ── Mood Config ───────────────────────────────────────────────────
export const moodConfig: Record<string, { emoji: string; label: string; color: string }> = {
  happy:    { emoji: '😊', label: 'Happy',    color: '#00D4AA' },
  grateful: { emoji: '🙏', label: 'Grateful', color: '#A8E063' },
  neutral:  { emoji: '😐', label: 'Neutral',  color: '#8890BB' },
  anxious:  { emoji: '😰', label: 'Anxious',  color: '#FFB020' },
  sad:      { emoji: '😢', label: 'Sad',      color: '#3D7EFF' },
  angry:    { emoji: '😤', label: 'Angry',    color: '#FF4757' },
  excited:  { emoji: '🤩', label: 'Excited',  color: '#FF6B35' },
};

// ── Prescription Frequencies ─────────────────────────────────────
export const frequencyConfig: Record<string, { label: string; times: string[] }> = {
  daily:        { label: 'Once Daily',        times: ['08:00'] },
  twice_daily:  { label: 'Twice Daily',       times: ['08:00', '20:00'] },
  thrice_daily: { label: 'Three Times Daily', times: ['08:00', '14:00', '20:00'] },
  four_times:   { label: 'Four Times Daily',  times: ['07:00', '12:00', '17:00', '22:00'] },
  weekly:       { label: 'Once Weekly',       times: ['08:00'] },
  as_needed:    { label: 'As Needed',         times: [] },
};
