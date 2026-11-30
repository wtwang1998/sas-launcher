import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { MOTION, MOTION_FALLBACK_MS, prefersReducedMotion } from '../lib/motion'

type Phase = 'closed' | 'opening' | 'open' | 'closing'

/**
 * 内容高度未知的展开容器：外层走 0fr → 1fr 的网格行过渡，内层裁切并淡入，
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
  children,
}: {
  open: boolean
  id?: string
  /** 外层网格行的类名，接管原来容器上的布局。 */
  className?: string
  /** 内层被裁切的内容的类名，放边框与内边距。 */
  contentClassName?: string
  children: ReactNode
}) {
  const [phase, setPhase] = useState<Phase>(open ? 'opening' : 'closed')
  const retained = useRef<ReactNode>(null)
  if (open) retained.current = children
  const content = open ? children : retained.current

  useEffect(() => {
    setPhase((current) => {
      if (open) return current === 'open' ? current : 'opening'
      return current === 'closed' ? current : 'closing'
    })
  }, [open])

  // opening 只活一帧：先以 0fr 上屏，再切到 1fr，过渡才有起点。
  useEffect(() => {
    if (phase !== 'opening') return
    if (prefersReducedMotion()) {
      setPhase('open')
      return
    }
    const frame = window.requestAnimationFrame(() => setPhase('open'))
    return () => window.cancelAnimationFrame(frame)
  }, [phase])

  const finish = useCallback(() => setPhase('closed'), [])

  useEffect(() => {
    if (phase !== 'closing') return
    if (prefersReducedMotion()) {
      finish()
      return
    }
    const timer = window.setTimeout(finish, MOTION.base + MOTION_FALLBACK_MS)
    return () => window.clearTimeout(timer)
  }, [phase, finish])

  if (phase === 'closed') return null

  const closing = phase === 'closing'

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
