import { type ReactNode, useRef } from 'react'
import { MOTION } from '../lib/motion'
import { usePresence } from '../lib/presence'

/**
 * why: A container of unknown content height: the outer row animates 0fr → 1fr while
 * the inner one clips and fades in, so long notes and multi-row forms open smoothly
 * without a hard-coded max-height.
 *
 * While it collapses the parent no longer renders children, so the last copy is kept
 * here and unmounted after the animation plays; during that window the block is
 * inert + aria-hidden, out of reach of both the keyboard and the screen reader.
 */
export function Collapsible({
  open,
  id,
  className = '',
  contentClassName = '',
  duration = MOTION.base,
  children,
}: {
  open: boolean
  id?: string
  /** contract: Class of the outer grid row, which now carries the layout. */
  className?: string
  /** contract: Class of the clipped inner content, which carries border and padding. */
  contentClassName?: string
  /** constraint: Collapse duration in ms; must match the stylesheet transition. */
  duration?: number
  children: ReactNode
}) {
  const { phase, mounted, closing, finish } = usePresence(open, duration)
  const retained = useRef<ReactNode>(null)
  if (open) retained.current = children
  const content = open ? children : retained.current

  if (!mounted) return null

  return (
    <div
      id={id}
      className={`collapsible ${className}`.trim()}
      data-state={phase}
      inert={closing}
      aria-hidden={closing || undefined}
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && closing) finish()
      }}
    >
      <div className={`collapsible-clip ${contentClassName}`.trim()}>{content}</div>
    </div>
  )
}
