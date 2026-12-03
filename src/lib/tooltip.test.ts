import { describe, expect, it } from 'vitest'
import { placeTip, type TipRect } from './tooltip'

/**
 * why: The landing spot is pure rectangle maths: anchor (question mark or swatch),
 * bubble size, allowed container. Every number is worked by hand and never reuses the
 * formula under test, or the assertion would just be a copy of the implementation.
 */
const viewport: TipRect = { left: 0, top: 0, width: 1000, height: 800 }
const anchor = (left: number, top: number): TipRect => ({ left, top, width: 16, height: 16 })

describe('placeTip', () => {
  it('hangs under the anchor and lines its right edge up with it', () => {
    // 100 + 16 + 6 = 122; 600 + 16 - 320 = 296, still inside [8, 672].
    expect(placeTip(anchor(600, 100), { width: 320, height: 60 }, viewport)).toEqual({
      left: 296,
      top: 122,
      side: 'below',
    })
  })

  it('flips above when the container bottom is too close', () => {
    // Container bottom 700-8=692, so below needs 722; above 640-6-60=574.
    const card: TipRect = { left: 0, top: 0, width: 1000, height: 700 }
    expect(placeTip(anchor(600, 640), { width: 320, height: 60 }, card)).toEqual({
      left: 296,
      top: 574,
      side: 'above',
    })
  })

  it('takes the roomier side when neither side fits, and stays inside', () => {
    // Below has 192-82=110 left, above has 60-6-8=46, so below wins; top clamps to 72.
    const card: TipRect = { left: 0, top: 0, width: 1000, height: 200 }
    expect(placeTip(anchor(600, 60), { width: 320, height: 120 }, card)).toEqual({
      left: 296,
      top: 72,
      side: 'below',
    })
  })

  it('pushes the bubble right when it would hang past the left edge', () => {
    // 276 - 320 = -44, so it sits against the container's left inset of 8.
    expect(placeTip(anchor(260, 100), { width: 320, height: 60 }, viewport)).toEqual({
      left: 8,
      top: 122,
      side: 'below',
    })
  })

  it('pulls the bubble left when it would hang past the right edge', () => {
    // 996 - 320 = 676, past the 1000-8-320=672 limit.
    expect(placeTip(anchor(980, 100), { width: 320, height: 60 }, viewport)).toEqual({
      left: 672,
      top: 122,
      side: 'below',
    })
  })

  it('left-aligns when the container is narrower than the bubble', () => {
    // The container is only 200 wide: neither side fits, so it falls back to left 308.
    const card: TipRect = { left: 300, top: 0, width: 200, height: 800 }
    expect(placeTip(anchor(380, 100), { width: 320, height: 60 }, card)).toEqual({
      left: 308,
      top: 122,
      side: 'below',
    })
  })

  it('stays inside when the anchor itself sits above the container', () => {
    // After scrolling the anchor sits above the container: below would need
    // 110+16+6=132, past the container's top inset of 138, so it clamps to 138.
    const card: TipRect = { left: 0, top: 130, width: 1000, height: 400 }
    expect(placeTip(anchor(600, 110), { width: 320, height: 60 }, card)).toEqual({
      left: 296,
      top: 138,
      side: 'below',
    })
  })
})
