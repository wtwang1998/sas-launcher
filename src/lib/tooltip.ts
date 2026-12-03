/**
 * why: Where the floating bubble lands: given the anchor, the bubble size and the
 * container it may occupy, compute a position that nothing clips.
 *
 * Coordinates are viewport coordinates (the `getBoundingClientRect` kind), because the
 * bubble renders on body with `position: fixed`: an `overflow: hidden` ancestor cannot
 * clip it and a scrolling ancestor cannot cut it in half. The caller supplies the
 * container (the nearest clipping ancestor, or the viewport), and as long as the
 * bubble lands inside that container's inset it neither covers the sidebar nor gets
 * cut by the card edge.
 *
 * This is arithmetic only, no DOM: the out-of-bounds, flip and narrow-container
 * branches have to be pinned with hand-worked numbers in jsdom, and the real machine
 * only re-checks the pixels.
 */

export type TipRect = { left: number; top: number; width: number; height: number }

export type TipSize = { width: number; height: number }

export type TipPlacement = {
  left: number
  top: number
  /** contract: Whether the bubble sits below or above the anchor; flipping is the only
   *  direction change that follows the anchor. */
  side: 'below' | 'above'
}

/** contract: The gap between the bubble and the anchor. */
const GAP = 6

/** why: The minimum distance from the bubble to the container edge, so it never hugs the border. */
const EDGE = 8

const clamp = (value: number, min: number, max: number): number =>
  max < min ? min : Math.min(Math.max(value, min), max)

/**
 * contract: The default is below the anchor, right-aligned (the old `right: 0`
 * behaviour, so the bubble expands leftwards when the anchor sits mid-row); if below
 * does not fit it flips above; when neither fits it takes the roomier side and clamps
 * the bubble into the container — better to cover the anchor than to hang half a card
 * outside.
 */
export function placeTip(anchor: TipRect, bubble: TipSize, bounds: TipRect): TipPlacement {
  const minTop = bounds.top + EDGE
  const maxTop = bounds.top + bounds.height - EDGE - bubble.height
  const bottomEdge = bounds.top + bounds.height - EDGE

  const belowTop = anchor.top + anchor.height + GAP
  const aboveTop = anchor.top - GAP - bubble.height
  const fitsBelow = belowTop <= maxTop
  const fitsAbove = aboveTop >= minTop

  let side: TipPlacement['side']
  if (fitsBelow) side = 'below'
  else if (fitsAbove) side = 'above'
  else side = bottomEdge - belowTop >= anchor.top - GAP - minTop ? 'below' : 'above'

  const leftEdge = bounds.left + EDGE
  const rightEdge = bounds.left + bounds.width - EDGE - bubble.width

  return {
    left: clamp(anchor.left + anchor.width - bubble.width, leftEdge, rightEdge),
    top: clamp(side === 'below' ? belowTop : aboveTop, minTop, maxTop),
    side,
  }
}
