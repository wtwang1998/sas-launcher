/**
 * constraint: The eight accent families, mirroring the palette table in `src-tauri/src/palette.rs`.
 *
 * Values here are the contract the stylesheet is held to: every `--accent` and
 * `--on-accent` in a `:root[data-palette="…"]` block must equal the pair below,
 * and both pairs must clear WCAG AA against the paper colour of that scheme
 * (`style.test.ts`). `contrast` is the only palette that may also move surfaces.
 */
export interface AccentPair {
  light: string
  dark: string
}

/**
 * why: The neutral tokens a surface-aware palette may move. Everything else in
 * `:root` (shadows, motion, semantic colours) either derives from these or is
 * deliberately shared, so a palette that redefines all fourteen re-skins the
 * whole surface layer without inventing a second theming axis.
 */
export const SURFACE_TOKENS = [
  '--canvas',
  '--sidebar',
  '--paper',
  '--paper-soft',
  '--text',
  '--muted',
  '--placeholder',
  '--nav-text',
  '--button-text',
  '--chip-text',
  '--line',
  '--line-faint',
  '--line-strong',
  '--line-hover',
  '--line-control',
] as const

export type SurfaceToken = (typeof SURFACE_TOKENS)[number]

export type Surfaces = Record<SurfaceToken, AccentPair>

export interface PaletteData {
  id: string
  accent: AccentPair
  /** contract: Text drawn *on* the accent (buttons, toast, selected chip). */
  onAccent: AccentPair
  /**
   * contract: Present only for palettes whose promise is a different surface, not just a
   * different accent: `paper` warms the ground, `contrast` pushes it to the
   * extremes. Absent means "accent only" — the palette must not declare any of
   * these tokens, which `style.test.ts` enforces.
   */
  surfaces?: Surfaces
}

export const PALETTES: PaletteData[] = [
  {
    id: 'teal',
    accent: { light: '#12675b', dark: '#4fb3a1' },
    onAccent: { light: '#ffffff', dark: '#0b1113' },
  },
  {
    id: 'indigo',
    accent: { light: '#3b4fd6', dark: '#8b9bff' },
    onAccent: { light: '#ffffff', dark: '#0b1113' },
  },
  {
    id: 'violet',
    accent: { light: '#6b3fd4', dark: '#b79bff' },
    onAccent: { light: '#ffffff', dark: '#0b1113' },
  },
  {
    id: 'ruby',
    accent: { light: '#a81f4d', dark: '#ff7a9c' },
    onAccent: { light: '#ffffff', dark: '#0b1113' },
  },
  {
    id: 'amber',
    accent: { light: '#8a4b06', dark: '#e0a44a' },
    onAccent: { light: '#ffffff', dark: '#0b1113' },
  },
  {
    id: 'graphite',
    accent: { light: '#3b4652', dark: '#b9c6d4' },
    onAccent: { light: '#ffffff', dark: '#0b1113' },
  },
  {
    id: 'paper',
    accent: { light: '#7a4a22', dark: '#d8a86a' },
    onAccent: { light: '#ffffff', dark: '#0b1113' },
    surfaces: {
      '--canvas': { light: '#f6f0e3', dark: '#1a1713' },
      '--sidebar': { light: '#f0e8d9', dark: '#201c17' },
      '--paper': { light: '#fdf8ee', dark: '#241f19' },
      '--paper-soft': { light: '#f9f2e4', dark: '#201c16' },
      '--text': { light: '#211c16', dark: '#efe6d9' },
      '--muted': { light: '#665b4c', dark: '#b8ab98' },
      '--placeholder': { light: '#6f6353', dark: '#a29584' },
      '--nav-text': { light: '#474035', dark: '#cdc2b2' },
      '--button-text': { light: '#3a332b', dark: '#ded3c3' },
      '--chip-text': { light: '#4a4237', dark: '#c4b8a6' },
      '--line': { light: '#e3d7c3', dark: '#332c23' },
      '--line-faint': { light: '#efe6d5', dark: '#2b251e' },
      '--line-strong': { light: '#d1c1a7', dark: '#42392d' },
      '--line-hover': { light: '#c4b294', dark: '#544839' },
      '--line-control': { light: '#878175', dark: '#7a7267' },
    },
  },
  {
    id: 'contrast',
    accent: { light: '#000000', dark: '#ffffff' },
    onAccent: { light: '#ffffff', dark: '#000000' },
    surfaces: {
      '--canvas': { light: '#ffffff', dark: '#000000' },
      '--sidebar': { light: '#ffffff', dark: '#000000' },
      '--paper': { light: '#ffffff', dark: '#000000' },
      '--paper-soft': { light: '#f2f2f2', dark: '#0d0d0d' },
      '--text': { light: '#000000', dark: '#ffffff' },
      '--muted': { light: '#1a1a1a', dark: '#e6e6e6' },
      '--placeholder': { light: '#2e2e2e', dark: '#d4d4d4' },
      '--nav-text': { light: '#000000', dark: '#ffffff' },
      '--button-text': { light: '#000000', dark: '#ffffff' },
      '--chip-text': { light: '#000000', dark: '#ffffff' },
      '--line': { light: '#000000', dark: '#6f6f6f' },
      '--line-faint': { light: '#9a9a9a', dark: '#3a3a3a' },
      '--line-strong': { light: '#000000', dark: '#ffffff' },
      '--line-hover': { light: '#000000', dark: '#ffffff' },
      '--line-control': { light: '#000000', dark: '#ffffff' },
    },
  },
]
