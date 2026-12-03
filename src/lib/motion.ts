/**
 * contract: Motion durations in ms. The `--motion-*` tokens in the stylesheet mirror
 * this one for one: CSS owns the transition, JS only measures one when it has to wait
 * for an animation to end (collapse, exit). motion.test.ts compares the two sides,
 * so changing one and missing the other goes red.
 */
export const MOTION = {
  fast: 120,
  base: 200,
  dialog: 140,
} as const

/** contract: A transition event may be lost (element hidden, window covered); the timeout forces the end. */
export const MOTION_FALLBACK_MS = 120

/**
 * why: Whether the system asks for reduced motion. jsdom has no matchMedia, and a
 * browser test double may lack it too, so both layers are covered.
 */
export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true
}
