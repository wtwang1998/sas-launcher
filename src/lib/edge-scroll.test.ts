import { describe, expect, it } from 'vitest'
import {
  clampEdgeScrollStep,
  dragScrollRemainingPx,
  dragTargetIndex,
  dropLinePosition,
  edgeScrollDeltaPx,
} from './edge-scroll'

/**
 * why: While a drag is held against the edge of a scrolling list, it has to
 * keep scrolling on its own. How much it scrolls in one frame is a pure
 * question of pointer position and elapsed time, so the curve is pinned here
 * instead of being read back out of a live scroll position.
 */
const viewport = { viewportTop: 0, viewportBottom: 300 }

describe('edgeScrollDeltaPx', () => {
  it('does not scroll while the pointer is away from both edges', () => {
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 150, dtMs: 50 })).toBe(0)
  })

  it('does not scroll at the inner boundary of the edge zone', () => {
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 260, dtMs: 50 })).toBe(0)
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 259, dtMs: 50 })).toBe(0)
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 40, dtMs: 50 })).toBe(0)
  })

  it('scrolls down faster the deeper the pointer sits in the bottom zone', () => {
    // Halfway into the 40px zone for 50ms: half of 720px/s.
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 280, dtMs: 50 })).toBe(18)
    // On the edge itself: the full speed.
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 300, dtMs: 50 })).toBe(36)
  })

  it('keeps the full speed when the pointer is dragged past the bottom edge', () => {
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 340, dtMs: 50 })).toBe(36)
  })

  it('scrolls up symmetrically at the top edge', () => {
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 20, dtMs: 50 })).toBe(-18)
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 0, dtMs: 50 })).toBe(-36)
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: -30, dtMs: 50 })).toBe(-36)
  })

  it('clamps a long frame gap so a stalled frame does not jump', () => {
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 300, dtMs: 500 })).toBe(72)
  })

  it('does not scroll for a zero or negative frame gap', () => {
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 300, dtMs: 0 })).toBe(0)
    expect(edgeScrollDeltaPx({ ...viewport, pointerY: 300, dtMs: -16 })).toBe(0)
  })
})

describe('dragTargetIndex', () => {
  // Rows 40px tall on a 50px pitch: middles at 20, 70, 120.
  const rects = [
    { top: 0, height: 40 },
    { top: 50, height: 40 },
    { top: 100, height: 40 },
  ]

  it('picks the last row whose middle the pointer has passed', () => {
    expect(dragTargetIndex(rects, 65, 0)).toBe(0)
    expect(dragTargetIndex(rects, 75, 0)).toBe(1)
    expect(dragTargetIndex(rects, 500, 0)).toBe(2)
    expect(dragTargetIndex(rects, 5, 0)).toBe(0)
  })

  it('shifts the middles by how far the list has scrolled since the press', () => {
    // Scrolled down 50px since the press: the same pointer position now
    // sits past the third row's middle.
    expect(dragTargetIndex(rects, 75, 50)).toBe(2)
    // Scrolled up 20px: the second row's middle has moved below the pointer.
    expect(dragTargetIndex(rects, 75, -20)).toBe(0)
  })
})

describe('dragScrollRemainingPx', () => {
  // Content spans 0..140 in press-time viewport coordinates.
  const rects = [
    { top: 0, height: 40 },
    { top: 50, height: 40 },
    { top: 100, height: 40 },
  ]

  it('reports how far the viewport can still move in each direction', () => {
    expect(dragScrollRemainingPx(rects, 0, 100, 0)).toEqual({ up: 0, down: 40 })
    expect(dragScrollRemainingPx(rects, 0, 100, 20)).toEqual({ up: 20, down: 20 })
    expect(dragScrollRemainingPx(rects, 0, 100, 40)).toEqual({ up: 40, down: 0 })
  })

  it('never reports negative room', () => {
    expect(dragScrollRemainingPx(rects, 0, 100, 90)).toEqual({ up: 90, down: 0 })
    expect(dragScrollRemainingPx(rects, 0, 100, -30)).toEqual({ up: 0, down: 70 })
  })
})

describe('clampEdgeScrollStep', () => {
  it('clips the step to the room left in its direction', () => {
    expect(clampEdgeScrollStep(36, { up: 40, down: 40 })).toBe(36)
    expect(clampEdgeScrollStep(36, { up: 40, down: 10 })).toBe(10)
    expect(clampEdgeScrollStep(-36, { up: 10, down: 40 })).toBe(-10)
    expect(clampEdgeScrollStep(0, { up: 0, down: 0 })).toBe(0)
  })
})

describe('dropLinePosition', () => {
  // Rows 40px tall on a 50px pitch, list top 10px below the measured origin.
  // A drag pressed on row 0 shifts the rows it crosses by that 50px pitch.
  const rects = [
    { top: 0, height: 40 },
    { top: 50, height: 40 },
    { top: 100, height: 40 },
  ]

  it('sits in the gap below the shifted target row while dragging down', () => {
    expect(dropLinePosition(rects, 1, 10, 75, 0, 0, 50)).toEqual({ topPx: 40, pastEnd: false })
  })

  it('moves below the shifted last card once the pointer passes its bottom', () => {
    expect(dropLinePosition(rects, 2, 10, 200, 0, 0, 50)).toEqual({ topPx: 90, pastEnd: true })
  })

  it('stays at the last row shifted bottom when the pointer is only at its bottom edge', () => {
    expect(dropLinePosition(rects, 2, 10, 140, 0, 0, 50)).toEqual({ topPx: 90, pastEnd: false })
  })

  it('judges past-end against the scrolled position, keeping the same line spot', () => {
    // Scrolled 50px since the press: the last bottom now sits at 90, so 200 is past
    // it, and the line still lands in the same list-local spot below the shifted card.
    expect(dropLinePosition(rects, 2, 10, 200, 50, 0, 50)).toEqual({ topPx: 90, pastEnd: true })
    // Pointer at 80 with 50px of scroll is inside the last row (40..90), not past it.
    expect(dropLinePosition(rects, 2, 10, 80, 50, 0, 50)).toEqual({ topPx: 90, pastEnd: false })
  })

  it('keeps the line at the unshifted top when dragging up', () => {
    // From row 2 the step is its own height plus the gap (50 here): the target
    // row shifts down, and the line stays in the gap above it.
    expect(dropLinePosition(rects, 1, 10, 75, 0, 2, 50)).toEqual({ topPx: 40, pastEnd: false })
  })

  it('puts the line below a tall target row instead of inside it when dragging down', () => {
    // Row 1 is 100px tall on a 50px pitch from row 0: shifting it up by the 50px
    // step leaves its bottom at 100, and the line belongs in the gap below.
    const tallRects = [
      { top: 0, height: 40 },
      { top: 50, height: 100 },
      { top: 160, height: 40 },
    ]
    expect(dropLinePosition(tallRects, 1, 0, 110, 0, 0, 50)).toEqual({
      topPx: 110,
      pastEnd: false,
    })
  })

  it('puts the past-end line below the shifted last card', () => {
    const tallRects = [
      { top: 0, height: 40 },
      { top: 50, height: 100 },
      { top: 160, height: 40 },
    ]
    // Last bottom at 200 unshifted, shifted up 50: the line sits at 160.
    expect(dropLinePosition(tallRects, 2, 0, 300, 0, 0, 50)).toEqual({
      topPx: 160,
      pastEnd: true,
    })
  })
})
