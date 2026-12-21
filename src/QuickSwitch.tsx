import { listen } from '@tauri-apps/api/event'
import { Search, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { api } from './api'
import type { OverlayEntry } from './api'
import { issueText } from './i18n'
import { useI18n } from './i18n/provider'
import { formatElapsed } from './lib/format'
import { prefersReducedMotion } from './lib/motion'
import {
  OVERLAY_MOTION,
  type DrawerMotion,
  concealOverlayMotion,
  reopenOverlayMotion,
  revealOverlayMotion,
} from './lib/overlay-motion'
import { type Hit, type SearchKey, rankSessions } from './lib/search'

export type { OverlayEntry }

type Builder = (name: string) => SearchKey

const SILENT = /[\s·]/u

const LIST = 'quick-switch-list'

/** contract: One id per option, derived from the entry so a re-render never renames the
 *  row the field points at. */
function optionId(id: string | undefined) {
  return id === undefined ? undefined : `quick-switch-option-${id}`
}

// The span counts units, which skip separators; the highlight needs character
// indices in the displayed name, so this walks both and keeps them in step.
function marked(name: string, span: Hit['span']) {
  if (!span) return name
  const chars = [...name]
  let unit = -1
  let from = -1
  let to = -1
  chars.forEach((char, index) => {
    if (SILENT.test(char)) return
    unit += 1
    if (unit === span.from) from = index
    if (unit === span.to) to = index
  })
  if (from < 0 || to < from) return name
  return (
    <>
      {chars.slice(0, from).join('')}
      <mark className="quick-switch-hit">{chars.slice(from, to + 1).join('')}</mark>
      {chars.slice(to + 1).join('')}
    </>
  )
}

function naturalCardHeight(
  surface: HTMLElement,
  body: HTMLElement,
  fallbackHeight: number,
  fallbackBodyHeight: number,
) {
  const bodyHeight = body.getBoundingClientRect().height
  const style = window.getComputedStyle(surface)
  const chrome = [
    style.paddingTop,
    style.paddingBottom,
    style.borderTopWidth,
    style.borderBottomWidth,
  ].map((value) => Number.parseFloat(value))
  if (chrome.every((value) => Number.isFinite(value))) {
    return bodyHeight + chrome.reduce((sum, value) => sum + value, 0)
  }
  return Math.abs(bodyHeight - fallbackBodyHeight) < 0.5 ? fallbackHeight : bodyHeight
}

/** contract: The hotkey panel lists only running sessions, filtered by a syllable
 * query, in an order that does not depend on how the list arrived. The dictionary
 * loads after the first paint, so opening the panel never waits on it; until it
 * lands the query still matches the raw names. */
export function QuickSwitch({
  entries,
  now = Date.now(),
  onMeasured,
  targetScale,
  press,
  shownPress,
}: {
  entries: readonly OverlayEntry[]
  now?: number
  onMeasured?: (width: number) => void
  targetScale?: number
  press?: number
  shownPress?: number
}) {
  const backdrop = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [measuring, setMeasuring] = useState(onMeasured !== undefined)
  const [revealPhase, setRevealPhase] = useState<'idle' | 'opening' | 'open' | 'closing'>('idle')
  const opening = useRef<DrawerMotion | null>(null)
  const closing = useRef<DrawerMotion | null>(null)
  const closingNatural = useRef(0)
  const closingRef = useRef(false)
  const closedRef = useRef(false)
  const closeTimer = useRef<number | null>(null)
  const openTimer = useRef<number | null>(null)
  const drawer = useRef<{
    surface: HTMLElement
    body: HTMLElement
    height: number
    bodyHeight: number
  } | null>(null)
  const startedRef = useRef(false)
  const requestCloseRef = useRef<() => void>(() => {})
  const toggleRef = useRef<() => void>(() => {})
  const startOpeningRef = useRef<() => void>(() => {})
  const shownPressRef = useRef(shownPress)
  shownPressRef.current = shownPress
  const animated = onMeasured !== undefined

  const startOpening = () => {
    if (startedRef.current || closingRef.current || closedRef.current) return
    const spec = drawer.current
    if (!spec) return
    startedRef.current = true
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current)
      openTimer.current = null
    }
    const animation = revealOverlayMotion(spec.surface, spec.body, spec.height, false)
    opening.current = animation
    if (!animation) {
      backdrop.current?.removeAttribute('data-reveal')
      setRevealPhase('open')
      return
    }
    animation.finished.then(
      () => {
        if (opening.current !== animation) return
        opening.current = null
        if (!closingRef.current && !closedRef.current) {
          backdrop.current?.removeAttribute('data-reveal')
          setRevealPhase('open')
        }
      },
      () => {},
    )
  }
  startOpeningRef.current = startOpening

  function finishClose() {
    if (!animated || closedRef.current) return
    closedRef.current = true
    closingRef.current = true
    opening.current?.cancel()
    opening.current = null
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current)
      openTimer.current = null
    }
    void api.hideOverlay()
  }

  function requestClose() {
    if (!animated) {
      void api.hideOverlay()
      return
    }
    if (closingRef.current || closedRef.current) return
    closingRef.current = true
    startedRef.current = true
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current)
      openTimer.current = null
    }
    const surface = card.current
    const body = content.current
    const fromHeight = surface ? surface.getBoundingClientRect().height : 0
    const openingNow = opening.current !== null
    const naturalHeight =
      openingNow && surface && body
        ? naturalCardHeight(
            surface,
            body,
            drawer.current?.height ?? fromHeight,
            drawer.current?.bodyHeight ?? 0,
          )
        : fromHeight
    const computedOpacity = surface
      ? Number.parseFloat(window.getComputedStyle(surface).opacity)
      : 1
    const fromOpacity = Number.isFinite(computedOpacity) ? computedOpacity : 1
    closingNatural.current = naturalHeight || fromHeight
    if (drawer.current && surface && body) {
      drawer.current = {
        surface,
        body,
        height: closingNatural.current,
        bodyHeight: body.getBoundingClientRect().height,
      }
    }
    if (opening.current) {
      opening.current.cancel()
      opening.current = null
    }
    backdrop.current?.setAttribute('data-reveal', 'closing')
    setRevealPhase('closing')
    if (prefersReducedMotion()) {
      finishClose()
      return
    }
    const animation =
      surface && body && fromHeight > 0
        ? concealOverlayMotion(
            surface,
            body,
            naturalHeight || fromHeight,
            fromHeight,
            fromOpacity,
            false,
          )
        : null
    closing.current = animation
    closeTimer.current = window.setTimeout(
      finishClose,
      OVERLAY_MOTION.hideMs + OVERLAY_MOTION.closeFallbackMs,
    )
    if (animation) animation.finished.then(finishClose, () => {})
  }
  requestCloseRef.current = requestClose

  function reopenFromClose() {
    if (!animated || closedRef.current) return
    const surface = card.current
    const body = content.current
    if (!surface || !body) return
    const naturalHeight =
      closingNatural.current || drawer.current?.height || surface.getBoundingClientRect().height
    const renderedHeight = surface.getBoundingClientRect().height
    const opacityValue = Number.parseFloat(window.getComputedStyle(surface).opacity)
    const fromOpacity = Number.isFinite(opacityValue) ? opacityValue : 1
    closingRef.current = false
    if (closing.current) {
      closing.current.cancel()
      closing.current = null
    }
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    const bodyHeight = body.getBoundingClientRect().height
    drawer.current = { surface, body, height: naturalHeight, bodyHeight }
    backdrop.current?.setAttribute('data-reveal', 'opening')
    setRevealPhase('opening')
    const animation = reopenOverlayMotion(
      surface,
      body,
      naturalHeight,
      renderedHeight,
      fromOpacity,
      false,
    )
    opening.current = animation
    if (!animation) {
      backdrop.current?.removeAttribute('data-reveal')
      setRevealPhase('open')
      return
    }
    animation.finished.then(
      () => {
        if (opening.current !== animation) return
        opening.current = null
        if (!closingRef.current && !closedRef.current) {
          backdrop.current?.removeAttribute('data-reveal')
          setRevealPhase('open')
        }
      },
      () => {},
    )
  }

  function toggle() {
    if (!animated || closedRef.current) return
    if (closingRef.current) {
      reopenFromClose()
      return
    }
    requestClose()
  }
  toggleRef.current = toggle

  useEffect(() => {
    closedRef.current = false
    closingRef.current = false
    return () => {
      closedRef.current = true
      closingRef.current = true
      opening.current?.cancel()
      opening.current = null
      closing.current?.cancel()
      closing.current = null
      if (closeTimer.current !== null) {
        window.clearTimeout(closeTimer.current)
        closeTimer.current = null
      }
      if (openTimer.current !== null) {
        window.clearTimeout(openTimer.current)
        openTimer.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!animated) return
    let alive = true
    const unlisten = listen<number>('overlay:dismiss', (event) => {
      if (alive && event.payload === press) requestCloseRef.current()
    })
    const unlistenToggle = listen<number>('overlay:toggle', (event) => {
      if (alive && event.payload === press) toggleRef.current()
    })
    return () => {
      alive = false
      void unlisten.then((off) => off())
      void unlistenToggle.then((off) => off())
    }
  }, [animated, press])

  useEffect(() => {
    if (animated && press !== undefined && shownPress === press) startOpeningRef.current()
  }, [animated, press, shownPress])

  useLayoutEffect(() => {
    if (!onMeasured || !measuring) return
    let alive = true
    const measure = async () => {
      const scaleChanged =
        targetScale !== undefined && Math.abs(window.devicePixelRatio - targetScale) > 0.01
      const fonts = document.fonts
      if (fonts) await fonts.ready
      while (
        alive &&
        targetScale !== undefined &&
        Math.abs(window.devicePixelRatio - targetScale) > 0.01
      ) {
        await new Promise((resolve) => window.setTimeout(resolve, 4))
      }
      if (!alive) return
      if (scaleChanged) {
        await new Promise<void>((resolve) => {
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
          } else {
            window.setTimeout(resolve, 0)
          }
        })
      }
      if (!alive || !card.current || closingRef.current || closedRef.current) return
      const width = Math.ceil(card.current.getBoundingClientRect().width)
      const surface = card.current
      const body = content.current
      const height = Math.ceil(surface.getBoundingClientRect().height)
      const animateOpen =
        animated &&
        !prefersReducedMotion() &&
        Boolean(body) &&
        height > 0 &&
        typeof surface.animate === 'function'
      if (animateOpen && body) {
        const bodyHeight = body.getBoundingClientRect().height
        drawer.current = { surface, body, height, bodyHeight }
        startedRef.current = false
        backdrop.current?.setAttribute('data-reveal', 'opening')
        setRevealPhase('opening')
        openTimer.current = window.setTimeout(
          () => startOpeningRef.current(),
          OVERLAY_MOTION.showFallbackMs,
        )
        if (press !== undefined && shownPressRef.current === press) {
          startOpeningRef.current()
        }
      } else {
        setRevealPhase('open')
      }
      setMeasuring(false)
      onMeasured(width)
    }
    void measure()
    return () => {
      alive = false
    }
  }, [measuring, onMeasured, targetScale, animated, press])

  useEffect(() => {
    // A press outside the card closes the panel, the way a click anywhere outside a
    // floating panel does. Listening on the document keeps the band decorative:
    // a click handler on a plain element is both an a11y finding and the wrong
    // model, because the band is not a control.
    const onPress = (event: MouseEvent) => {
      if (card.current && !card.current.contains(event.target as Node)) {
        requestCloseRef.current()
      }
    }
    document.addEventListener('mousedown', onPress)
    return () => document.removeEventListener('mousedown', onPress)
  }, [])

  useEffect(() => {
    if (!animated || typeof ResizeObserver === 'undefined' || !content.current) return
    const body = content.current
    const observer = new ResizeObserver(() => {
      const spec = drawer.current
      if (
        !spec ||
        spec.body !== body ||
        !opening.current ||
        closingRef.current ||
        closedRef.current
      ) {
        return
      }
      const nextHeight = body.getBoundingClientRect().height
      if (Math.abs(nextHeight - spec.bodyHeight) < 0.5) return
      opening.current.cancel()
      opening.current = null
      drawer.current = {
        ...spec,
        height: spec.surface.getBoundingClientRect().height,
        bodyHeight: nextHeight,
      }
      backdrop.current?.removeAttribute('data-reveal')
      setRevealPhase('open')
    })
    observer.observe(body)
    return () => observer.disconnect()
  }, [animated])
  const { language, t } = useI18n()
  const [failure, setFailure] = useState<unknown>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [build, setBuild] = useState<Builder | null>(null)
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    field.current?.focus()
  }, [])

  useEffect(() => {
    let alive = true
    const load = () => {
      void import('./lib/syllables').then((module) => {
        if (alive) setBuild(() => module.buildKey)
      })
    }
    const idle = (window as Window & { requestIdleCallback?: (callback: () => void) => number })
      .requestIdleCallback
    if (typeof idle === 'function') idle(load)
    else load()
    return () => {
      alive = false
    }
  }, [])

  const ranked = useMemo(() => {
    const byId = new Map(entries.map((entry) => [entry.id, entry]))
    const keys = entries.map((entry) => ({
      id: entry.id,
      startedAt: entry.startedAt,
      key: build ? build(entry.name) : { raw: entry.name.toLowerCase(), units: [] },
    }))
    return rankSessions(keys, query).flatMap(({ id, hit }) => {
      const entry = byId.get(id)
      return entry ? [{ entry, hit }] : []
    })
  }, [entries, query, build])

  const chosen = Math.max(0, Math.min(active, ranked.length - 1))

  function open(id: string) {
    // A refused foreground must be said here: the panel is what the user is
    // looking at when the window does not come forward.
    void api.focusSession(id).then(
      () => {
        requestCloseRef.current()
      },
      (issue: unknown) => setFailure(issue),
    )
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive(Math.min(chosen + 1, ranked.length - 1))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive(Math.max(chosen - 1, 0))
      return
    }
    if (event.key === 'Enter') {
      const target = ranked[chosen]
      if (target) open(target.entry.id)
      return
    }
    if (event.key === 'Escape') {
      requestCloseRef.current()
    }
  }

  return (
    <div
      ref={backdrop}
      className="quick-switch-backdrop"
      data-reveal={revealPhase === 'opening' || revealPhase === 'closing' ? revealPhase : undefined}
    >
      <div
        ref={card}
        className="quick-switch"
        data-measuring={measuring ? '' : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={t('session.quickSwitchTitle')}
      >
        <div ref={content} className="quick-switch-body">
          {/* The field owns the edge and the accent ring, so focus reads as one control.
            The list is named by the same role pair a combo box uses, and the highlighted
            row is announced through aria-activedescendant: focus never leaves the field. */}
          <div className="quick-switch-field">
            <Search className="quick-switch-search-icon" size={15} aria-hidden />
            <input
              ref={field}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={LIST}
              aria-autocomplete="list"
              aria-activedescendant={optionId(ranked[chosen]?.entry.id)}
              aria-label={t('session.quickSwitchSearch')}
              className="quick-switch-search"
              placeholder={t('session.quickSwitchSearch')}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
              }}
              onKeyDown={onKeyDown}
            />
            {query !== '' && (
              <button
                type="button"
                className="icon-button quick-switch-clear"
                aria-label={t('common.clear')}
                onClick={() => {
                  setQuery('')
                  setActive(0)
                  field.current?.focus()
                }}
              >
                <X size={14} aria-hidden />
              </button>
            )}
          </div>
          <div
            id={LIST}
            role="listbox"
            aria-label={t('session.quickSwitchTitle')}
            className="quick-switch-list"
          >
            {ranked.map(({ entry, hit }, index) => (
              <button
                key={entry.id}
                type="button"
                role="option"
                id={optionId(entry.id)}
                aria-selected={index === chosen}
                className={`quick-switch-row${index === chosen ? ' active' : ''}`.trim()}
                onClick={() => open(entry.id)}
              >
                <span className="quick-switch-name">{marked(entry.name, hit?.span ?? null)}</span>
                <span className="quick-switch-age">{formatElapsed(entry.startedAt, now)}</span>
              </button>
            ))}
          </div>
          {ranked.length === 0 && (
            <p className="quick-switch-empty">{t('session.quickSwitchEmpty')}</p>
          )}
          {failure !== null && (
            <p className="quick-switch-failure" role="status">
              {issueText(language, failure)}
            </p>
          )}
          <p className="quick-switch-hint">{t('session.quickSwitchHint')}</p>
        </div>
      </div>
    </div>
  )
}
