/** contract: How close to a scrolling viewport edge a held drag starts scrolling it. */
export const EDGE_ZONE_PX = 40

/** contract: The fastest the list scrolls while a drag is pressed to the edge. */
export const EDGE_MAX_SPEED_PX_PER_SEC = 720

const MAX_FRAME_MS = 100

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * contract: How far a drag held near a viewport edge scrolls it in one frame.
 * The speed grows with how deep the pointer sits in the edge zone and is
 * capped at the edge itself, so pressing past the edge keeps the full speed
 * instead of stopping. The frame gap is clamped so a stalled frame (a tab
 * switch, a long task) does not turn into a jump.
 */
export const edgeScrollDeltaPx = (input: {
  pointerY: number
  viewportTop: number
  viewportBottom: number
  dtMs: number
}): number => {
  const dtSec = clamp(input.dtMs, 0, MAX_FRAME_MS) / 1000
  if (dtSec === 0) return 0
  const topDepth = clamp(input.viewportTop + EDGE_ZONE_PX - input.pointerY, 0, EDGE_ZONE_PX)
  if (topDepth > 0) {
    return -EDGE_MAX_SPEED_PX_PER_SEC * dtSec * (topDepth / EDGE_ZONE_PX)
  }
  const bottomDepth = clamp(input.pointerY - (input.viewportBottom - EDGE_ZONE_PX), 0, EDGE_ZONE_PX)
  if (bottomDepth > 0) {
    return EDGE_MAX_SPEED_PX_PER_SEC * dtSec * (bottomDepth / EDGE_ZONE_PX)
  }
  return 0
}

/**
 * contract: The drop target for a drag whose list scrolled after the press.
 * The row rects were measured at pointerdown and do not move with the scroll,
 * so each middle shifts back by how far the viewport has scrolled since.
 */
export const dragTargetIndex = (
  rects: ReadonlyArray<{ top: number; height: number }>,
  pointerY: number,
  scrollDelta: number,
): number => {
  let target = 0
  for (let i = 0; i < rects.length; i += 1) {
    if (pointerY > rects[i].top - scrollDelta + rects[i].height / 2) target = i
  }
  return target
}

/** contract: The gap between rows, where the end-of-list insertion line sits. */
export const ROW_GAP_PX = 10

/**
 * contract: How far the viewport can still scroll each way, from the rects frozen
 * at the press. Reading the live scrollable size instead would chase the dragged
 * row's own growing transform, whose visual overflow keeps extending the range.
 */
export const dragScrollRemainingPx = (
  rects: ReadonlyArray<{ top: number; height: number }>,
  viewportTop: number,
  viewportBottom: number,
  scrollDelta: number,
): { up: number; down: number } => {
  const first = rects[0]
  const last = rects[rects.length - 1]
  if (!first || !last) return { up: 0, down: 0 }
  return {
    up: Math.max(0, viewportTop - (first.top - scrollDelta)),
    down: Math.max(0, last.top + last.height - scrollDelta - viewportBottom),
  }
}

/** contract: An edge scroll step clipped to the room left in its direction. */
export const clampEdgeScrollStep = (
  step: number,
  remaining: { up: number; down: number },
): number => clamp(step, -remaining.up, remaining.down)

/**
 * contract: Where the drop line sits, and whether the pointer has passed the last
 * row altogether. Rows between the press slot and the target shift by the drag
 * step, so the line follows the shifted layout: dragging down it sits at the
 * target's shifted bottom plus the row gap (never inside a taller card), while
 * dragging up the unshifted top already sits in the opened gap. Past the end
 * the insertion point is below the shifted last card. The spots are list-local,
 * so scrolling since the press moves the judgement but not the line.
 */
export const dropLinePosition = (
  rects: ReadonlyArray<{ top: number; height: number }>,
  target: number,
  listTop: number,
  pointerY: number,
  scrollDelta: number,
  from: number,
  step: number,
): { topPx: number; pastEnd: boolean } => {
  const last = rects[rects.length - 1]
  if (!last) return { topPx: 0, pastEnd: false }
  const pastEnd = target === rects.length - 1 && pointerY > last.top - scrollDelta + last.height
  if (pastEnd) {
    const shift = target > from ? step : 0
    return { topPx: last.top + last.height - shift - listTop + ROW_GAP_PX, pastEnd }
  }
  if (target > from) {
    const targetRect = rects[target]
    return {
      topPx: targetRect.top + targetRect.height - step - listTop + ROW_GAP_PX,
      pastEnd: false,
    }
  }
  return { topPx: rects[target].top - listTop, pastEnd: false }
}
