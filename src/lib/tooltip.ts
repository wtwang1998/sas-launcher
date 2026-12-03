/**
 * why: 浮层落点：给定锚点、气泡尺寸和「允许落点的容器」，算出一个不会被裁掉的位置。
 *
 * 坐标系是视口坐标（`getBoundingClientRect` 那套），因为气泡用 `position: fixed`
 * 渲染在 body 上：`overflow: hidden` 的祖先裁不到它，滚动时也不会被祖先的滚动
 * 容器裁一半。容器由调用方给（最近的裁剪祖先，没有就是视口），气泡只要落进容器
 * 的内缩边距里，就既不会压住侧栏，也不会被卡片边缘切掉。
 *
 * 这里只做算术，不碰 DOM：越界、翻面、窄容器这些分支要能在 jsdom 里用手算的
 * 数字锁住，真机只负责复核像素。
 */

export type TipRect = { left: number; top: number; width: number; height: number }

export type TipSize = { width: number; height: number }

export type TipPlacement = {
  left: number
  top: number
  /** contract: 气泡在锚点下方还是上方；翻面是唯一的「跟随锚点」的方向变化。 */
  side: 'below' | 'above'
}

/** contract: 气泡与锚点之间的空隙。 */
const GAP = 6

/** why: 气泡与容器内沿的最小距离，避免贴着卡片边框。 */
const EDGE = 8

const clamp = (value: number, min: number, max: number): number =>
  max < min ? min : Math.min(Math.max(value, min), max)

/**
 * contract: 默认挂在锚点下方、右缘对齐（和 `right: 0` 的老行为一致，锚点在行中时气泡
 * 向左展开）；下方放不下就翻到上方；两侧都放不下时选空得更多的一侧，并把气泡
 * 压回容器内——宁可盖住锚点，也不要一半露在卡片外。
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
