import type { ReactNode } from 'react'
import type { RowState } from '../lib/presence'

/**
 * contract: A shell around a list row: on exit it flattens the row, fades it and
 * blocks interaction; on enter it drops 4px from above. `as` keeps `<li>` inside a
 * `<ul>`, while a project card renders a `div`.
 */
export function PresenceRow({
  as: tag = 'div',
  state,
  className = '',
  children,
}: {
  as?: 'div' | 'li'
  state: RowState
  className?: string
  children: ReactNode
}) {
  const Tag = tag
  const leaving = state === 'exit'
  return (
    <Tag
      className={`row-slot ${className}`.trim()}
      data-state={state}
      inert={leaving}
      aria-hidden={leaving || undefined}
    >
      <div className="row-slot-clip">{children}</div>
    </Tag>
  )
}
