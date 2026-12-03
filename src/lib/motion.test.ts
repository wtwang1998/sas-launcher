/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest'
import css from '../style.css?raw'
import { MOTION, prefersReducedMotion } from './motion'

describe('motion tokens', () => {
  it('every_duration_constant_matches_its_css_token', () => {
    // Two sources of truth: JS waits in ms, CSS uses tokens. Drift either cuts the
    // collapse animation short or delays the unmount by a frame and blocks a click.
    for (const [name, ms] of Object.entries(MOTION)) {
      expect(css).toContain(`--motion-${name}: ${ms}ms;`)
    }
  })

  it('reduced_motion_is_unknown_until_the_platform_says_so', () => {
    // jsdom has no matchMedia; treat that as "no reduced-motion request".
    expect(prefersReducedMotion()).toBe(false)
  })
})
