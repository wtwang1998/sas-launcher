import type { ReactNode } from 'react'
import type { RowState } from '../lib/presence'

/**
 * contract: 列表行外面的一层壳：退场时把行压平、淡出并屏蔽交互，进场时从上方 4px 落下。
 * `as` 让 `<ul>` 里仍然渲染 `<li>`，项目卡片则是 `div`。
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
