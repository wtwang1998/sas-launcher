/**
 * contract: 动效时长（毫秒）。样式表里的 --motion-* 令牌与这里一一对应：
 * CSS 负责过渡本身，这里只在 JS 需要等一段动画结束（收起、退场）时使用。
 * motion.test.ts 会比对两边，改一侧而漏掉另一侧会红。
 */
export const MOTION = {
  fast: 120,
  base: 200,
  dialog: 140,
} as const

/** contract: 过渡事件可能丢（元素不可见、窗口被遮挡），超时后强制收尾。 */
export const MOTION_FALLBACK_MS = 120

/**
 * why: 系统是否要求减少动画。jsdom 没有 matchMedia，浏览器也可能在测试替身里
 * 缺这个方法，所以两层都要兜住。
 */
export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true
}
