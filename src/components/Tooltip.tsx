import { CircleHelp } from 'lucide-react'
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { placeTip, type TipRect } from '../lib/tooltip'

/**
 * why: 字段说明卡：一个加粗的设置名，加一句弱化的解释。
 *
 * 两种挂法：给 `label` 时渲染带圈问号按钮（字段旁的显式入口）；给 `children`
 * 时把气泡挂到子元素上（配色色块这种「元素本身就是入口」的地方，不额外加 Tab
 * 停点）。
 *
 * 气泡用 portal 挂到 body 上、`position: fixed` 定位，因为卡片是
 * `overflow: hidden` 的收起容器：留在原地会被裁掉（这正是它以前被切掉的原因）。
 * 坐标在布局阶段算好，通过 CSS 自定义属性下发——CSP 是 `style-src 'self'`，
 * 写 `style` 属性会被拦，而 CSSOM 写入不受影响，所以坐标只能这么传。
 */

type TooltipProps =
  | { title: string; text?: string; label: string; children?: undefined }
  | { title: string; text?: string; label?: undefined; children: ReactNode }

/** contract: 视口矩形，`fixed` 定位的坐标基准。 */
function viewportRect(): TipRect {
  return {
    left: 0,
    top: 0,
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight,
  }
}

/**
 * contract: 气泡允许落点的范围：最近一个会裁切子元素的祖先（卡片、对话框滚动区），
 * 再与视口求交——长表单的卡片可以比屏幕高，只按卡片算会把气泡放到屏幕外。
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

  // 气泡是 fixed 的，锚点一动它就和锚点脱节；收起比跟着重算便宜，也不会让人
  // 盯着一条悬在旧位置上的说明。
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  // 先渲染再量：布局阶段写坐标，绘制前完成，不会闪一下。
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

  // 悬停与焦点只用来「观察」锚点，不是它自己提供的交互；所以监听挂在 DOM 上，
  // 不往包装元素上写事件处理器——包装元素本身不是控件，读屏也不该把它当控件。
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
