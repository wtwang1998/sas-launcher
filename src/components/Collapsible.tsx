import { type ReactNode, useRef } from 'react'
import { MOTION } from '../lib/motion'
import { usePresence } from '../lib/presence'

/**
 * why: 内容高度未知的展开容器：外层走 0fr → 1fr 的网格行过渡，内层裁切并淡入，
 * 因此换行、长便签、多行表单都能平滑撑开，不用写死 max-height。
 *
 * 收起期间父组件已经不再渲染 children，这里留住收起前那一份，让它播完再卸载；
 * 这段时间整块内容 inert + aria-hidden，键盘与读屏都碰不到正在消失的东西。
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
  /** contract: 外层网格行的类名，接管原来容器上的布局。 */
  className?: string
  /** contract: 内层被裁切的内容的类名，放边框与内边距。 */
  contentClassName?: string
  /** constraint: 收起时长（毫秒），必须与样式里那条过渡对齐；只影响兜底定时器。 */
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
