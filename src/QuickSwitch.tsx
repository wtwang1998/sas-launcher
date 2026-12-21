import { Search, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { api } from './api'
import type { OverlayEntry } from './api'
import { issueText } from './i18n'
import { useI18n } from './i18n/provider'
import { formatElapsed } from './lib/format'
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

/** contract: The hotkey panel lists only running sessions, filtered by a syllable
 * query, in an order that does not depend on how the list arrived. The dictionary
 * loads after the first paint, so opening the panel never waits on it; until it
 * lands the query still matches the raw names. */
export function QuickSwitch({
  entries,
  now = Date.now(),
  onMeasured,
  targetScale,
}: {
  entries: readonly OverlayEntry[]
  now?: number
  onMeasured?: (width: number) => void
  targetScale?: number
}) {
  const card = useRef<HTMLDivElement>(null)
  const [measuring, setMeasuring] = useState(onMeasured !== undefined)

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
      if (!alive || !card.current) return
      const width = Math.ceil(card.current.getBoundingClientRect().width)
      setMeasuring(false)
      onMeasured(width)
    }
    void measure()
    return () => {
      alive = false
    }
  }, [measuring, onMeasured, targetScale])

  useEffect(() => {
    // A press outside the card closes the panel, the way a click anywhere outside a
    // floating panel does. Listening on the document keeps the band decorative:
    // a click handler on a plain element is both an a11y finding and the wrong
    // model, because the band is not a control.
    const onPress = (event: MouseEvent) => {
      if (card.current && !card.current.contains(event.target as Node)) {
        void api.hideOverlay()
      }
    }
    document.addEventListener('mousedown', onPress)
    return () => document.removeEventListener('mousedown', onPress)
  }, [])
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
        void api.hideOverlay()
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
      void api.hideOverlay()
    }
  }

  return (
    <div className="quick-switch-backdrop">
      <div
        ref={card}
        className="quick-switch"
        data-measuring={measuring ? '' : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={t('session.quickSwitchTitle')}
      >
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
  )
}
