import { CircleHelp } from 'lucide-react'
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { placeTip, type TipRect } from '../lib/tooltip'

/**
 * why: The field help card: a bold setting name and one muted explanation.
 *
 * Two ways in: with `label` it renders the circled question button, an explicit
 * entry beside the field; with `children` the bubble hangs on the child itself —
 * swatches, where the element already is the entry, so no extra tab stop.
 *
 * The bubble is portaled to body and positioned `fixed`, because the card is a
 * collapsing `overflow: hidden` container: left in place it would be clipped, which
 * is exactly why it used to be cut off. Coordinates are computed during layout and
 * handed over as CSS custom properties — the CSP is `style-src 'self'`, so a `style`
 * attribute is blocked while a CSSOM write is not, and that is the only way in.
 */

type TooltipProps =
  | { title: string; text?: string; label: string; children?: undefined }
  | { title: string; text?: string; label?: undefined; children: ReactNode }

/** contract: The viewport rectangle, the basis for `fixed` coordinates. */
function viewportRect(): TipRect {
  return {
    left: 0,
    top: 0,
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight,
  }
}

/**
 * contract: Where the bubble may land: the nearest ancestor that clips its children
 * (a card, a dialog scroller), intersected with the viewport — a tall form's card can
 * exceed the screen, and card-only bounds would put the bubble off-screen.
 */
function clipBounds(anchor: HTMLElement): TipRect {
  const viewport = viewportRect()
  let bounds = viewport
  for (let node = anchor.parentElement; node && node !== document.body; node = node.parentElement) {
    const style = getComputedStyle(node)
    const clips = [style.overflowX, style.overflowY].some(
      (value) => value !== '' && value !== 'visible',
    )
    if (!clips) continue
    const rect = node.getBoundingClientRect()
    const left = Math.max(rect.left, viewport.left)
    const top = Math.max(rect.top, viewport.top)
    bounds = {
      left,
      top,
      width: Math.max(0, Math.min(rect.left + rect.width, viewport.width) - left),
      height: Math.max(0, Math.min(rect.top + rect.height, viewport.height) - top),
    }
    break
  }
  return bounds
}

export function Tooltip(props: TooltipProps) {
  const { title, text, children } = props
  const id = useId()
  const anchorRef = useRef<HTMLSpanElement>(null)
  const bubbleRef = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)

  // The bubble is fixed, so it detaches from the anchor as soon as anything moves;
  // closing is cheaper than recomputing and never leaves a note floating over an
  // old position.
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    // Capture phase, like scroll: Escape dismisses only the topmost layer
    // instead of also triggering whatever sits below the bubble.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      close()
    }
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [open])

  // Render, then measure: coordinates are written during layout, before paint.
  useLayoutEffect(() => {
    if (!open) return
    const anchor = anchorRef.current
    const bubble = bubbleRef.current
    if (!anchor || !bubble) return
    const spot = placeTip(
      anchor.getBoundingClientRect(),
      { width: bubble.offsetWidth, height: bubble.offsetHeight },
      clipBounds(anchor),
    )
    bubble.style.setProperty('--tip-left', `${spot.left}px`)
    bubble.style.setProperty('--tip-top', `${spot.top}px`)
    bubble.dataset.side = spot.side
  }, [open])

  const bubble = open
    ? createPortal(
        <span className="tooltip-bubble" role="tooltip" id={id} ref={bubbleRef}>
          <span className="tooltip-title">{title}</span>
          {text ? <span className="tooltip-text">{text}</span> : null}
        </span>,
        document.body,
      )
    : null

  // Hover and focus only observe the anchor, they are not interactions it offers,
  // so the listeners go on the DOM node rather than handlers on the wrapper — the
  // wrapper is not a control and the screen reader should not treat it as one.
  useEffect(() => {
    const node = anchorRef.current
    if (!node) return
    const open = () => setOpen(true)
    const close = () => setOpen(false)
    node.addEventListener('pointerenter', open)
    node.addEventListener('pointerleave', close)
    node.addEventListener('focusin', open)
    node.addEventListener('focusout', close)
    return () => {
      node.removeEventListener('pointerenter', open)
      node.removeEventListener('pointerleave', close)
      node.removeEventListener('focusin', open)
      node.removeEventListener('focusout', close)
    }
  }, [])

  return (
    <span className="tooltip" ref={anchorRef}>
      {children === undefined ? (
        <button
          type="button"
          className="help-button"
          aria-label={props.label}
          aria-describedby={id}
          onClick={(event) => event.stopPropagation()}
        >
          <CircleHelp size={14} aria-hidden="true" />
        </button>
      ) : (
        children
      )}
      {bubble}
    </span>
  )
}
