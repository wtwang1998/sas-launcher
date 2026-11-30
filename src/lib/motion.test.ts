/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest'
import css from '../style.css?raw'
import { MOTION, prefersReducedMotion } from './motion'

describe('motion tokens', () => {
  it('every_duration_constant_matches_its_css_token', () => {
    // 两份事实源：JS 等动画结束时用毫秒数，CSS 用令牌。漂移会让收起动画
    // 被提前截断，或让卸载迟一拍、挡住下一次点击。
    for (const [name, ms] of Object.entries(MOTION)) {
      expect(css).toContain(`--motion-${name}: ${ms}ms;`)
    }
  })

  it('reduced_motion_is_unknown_until_the_platform_says_so', () => {
    // jsdom 没有 matchMedia，把它当“没要求减少动画”处理。
    expect(prefersReducedMotion()).toBe(false)
  })
})
