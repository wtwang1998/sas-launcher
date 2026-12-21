/**
 * contract: QcClip clipboard-window drawer motion. The surface stays anchored at
 * its top edge, starts at 75% of its final height, then follows a damped spring
 * while the full-height content slides down with the moving bottom edge.
 */
export const OVERLAY_MOTION = {
  revealMs: 400,
  hideMs: 140,
  startHeightRatio: 0.75,
  hideEndHeightRatio: 0.85,
  damping: 0.65,
  frequency: 9.5,
  fadeFraction: 0.4,
  samples: 48,
  // Rust may wait 6 x 20 ms for DPI plus show/focus scheduling; only start
  // without `overlay:shown` after that legitimate reveal budget has elapsed.
  showFallbackMs: 600,
  closeFallbackMs: 60,
} as const

export type DrawerMotion = {
  surface: Animation
  content: Animation
  play(): void
  pause(): void
  cancel(): void
  seek(ms: number): void
  readonly finished: Promise<void>
}

export function springProgress(progress: number): number {
  if (progress >= 1) return 1
  const { damping, frequency } = OVERLAY_MOTION
  const decay = damping * frequency
  const damped = frequency * Math.sqrt(1 - damping * damping)
  const t = Math.max(0, progress)
  const phase = damped * t
  return 1 - Math.exp(-decay * t) * (Math.cos(phase) + (decay / damped) * Math.sin(phase))
}

function easeInQuad(progress: number) {
  return progress * progress
}

function easeOutQuad(progress: number) {
  const inverse = 1 - Math.max(0, Math.min(1, progress))
  return 1 - inverse * inverse
}

function controller(surface: Animation, content: Animation): DrawerMotion {
  return {
    surface,
    content,
    play() {
      surface.play()
      content.play()
    },
    pause() {
      surface.pause()
      content.pause()
    },
    cancel() {
      surface.cancel()
      content.cancel()
    },
    seek(ms: number) {
      surface.currentTime = ms
      content.currentTime = ms
    },
    get finished() {
      return Promise.all([surface.finished, content.finished]).then(() => undefined)
    },
  }
}

/** contract: Expand the top-anchored surface and slide its full-size content down. */
export function revealOverlayMotion(
  surface: HTMLElement,
  content: HTMLElement,
  fullHeight: number,
  reducedMotion: boolean,
): DrawerMotion | null {
  if (reducedMotion || typeof surface.animate !== 'function') return null
  const surfaceFrames: Keyframe[] = []
  const contentFrames: Keyframe[] = []
  for (let index = 0; index <= OVERLAY_MOTION.samples; index += 1) {
    const t = index / OVERLAY_MOTION.samples
    const ratio =
      OVERLAY_MOTION.startHeightRatio + (1 - OVERLAY_MOTION.startHeightRatio) * springProgress(t)
    surfaceFrames.push({
      offset: t,
      height: `${fullHeight * ratio}px`,
      opacity: easeOutQuad(t / OVERLAY_MOTION.fadeFraction),
    })
    contentFrames.push({
      offset: t,
      transform: `translateY(${(ratio - 1) * fullHeight}px)`,
    })
  }
  const options: KeyframeAnimationOptions = {
    duration: OVERLAY_MOTION.revealMs,
    easing: 'linear',
    fill: 'none',
  }
  return controller(
    surface.animate(surfaceFrames, options),
    content.animate(contentFrames, options),
  )
}

/** contract: Continue from a closing frame back to the natural card height. */
export function reopenOverlayMotion(
  surface: HTMLElement,
  content: HTMLElement,
  naturalHeight: number,
  renderedHeight: number,
  fromOpacity: number,
  reducedMotion: boolean,
): DrawerMotion | null {
  if (reducedMotion || typeof surface.animate !== 'function') return null
  const safeHeight = Math.max(1, naturalHeight)
  const fromRatio = Math.max(0, renderedHeight) / safeHeight
  const opacity = Math.max(0, Math.min(1, fromOpacity))
  const surfaceFrames: Keyframe[] = []
  const contentFrames: Keyframe[] = []
  for (let index = 0; index <= OVERLAY_MOTION.samples; index += 1) {
    const t = index / OVERLAY_MOTION.samples
    const spring = springProgress(t)
    const ratio = fromRatio + (1 - fromRatio) * spring
    surfaceFrames.push({
      offset: t,
      height: `${safeHeight * ratio}px`,
      opacity: opacity + (1 - opacity) * easeOutQuad(t / OVERLAY_MOTION.fadeFraction),
    })
    contentFrames.push({
      offset: t,
      transform: `translateY(${(ratio - 1) * safeHeight}px)`,
    })
  }
  const options: KeyframeAnimationOptions = {
    duration: OVERLAY_MOTION.revealMs,
    easing: 'linear',
    fill: 'none',
  }
  return controller(
    surface.animate(surfaceFrames, options),
    content.animate(contentFrames, options),
  )
}

/** contract: Fold the rendered surface toward 85% of its natural height and fade it out. */
export function concealOverlayMotion(
  surface: HTMLElement,
  content: HTMLElement,
  naturalHeight: number,
  renderedHeight: number,
  fromOpacity: number,
  reducedMotion: boolean,
): DrawerMotion | null {
  if (reducedMotion || typeof surface.animate !== 'function') return null
  const safeHeight = Math.max(1, naturalHeight)
  const fromRatio = Math.max(0, renderedHeight) / safeHeight
  const surfaceFrames: Keyframe[] = []
  const contentFrames: Keyframe[] = []
  for (let index = 0; index <= OVERLAY_MOTION.samples; index += 1) {
    const t = index / OVERLAY_MOTION.samples
    const ratio = fromRatio + (OVERLAY_MOTION.hideEndHeightRatio - fromRatio) * easeInQuad(t)
    surfaceFrames.push({
      offset: t,
      height: `${safeHeight * ratio}px`,
      opacity: Math.max(0, fromOpacity) * (1 - t) * (1 - t),
    })
    contentFrames.push({
      offset: t,
      transform: `translateY(${(ratio - 1) * safeHeight}px)`,
    })
  }
  const options: KeyframeAnimationOptions = {
    duration: OVERLAY_MOTION.hideMs,
    easing: 'linear',
    fill: 'both',
  }
  return controller(
    surface.animate(surfaceFrames, options),
    content.animate(contentFrames, options),
  )
}
