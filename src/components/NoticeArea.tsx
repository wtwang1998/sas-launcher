import type { ReactNode } from 'react'
import { MOTION } from '../lib/motion'
import { Collapsible } from './Collapsible'

/**
 * why: 通知的常驻槽位。提示清空后槽位还留一帧，把横幅的高度收完再卸载，所以
 * 提示“消失”也是渐进的，页面不会在两帧之间突然抽掉一整条。
 *
 * 槽位本身一直在，页面不必为提示的出现与消失各重排一次。
 */
export function NoticeArea({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <Collapsible open={open} duration={MOTION.dialog} className="notice-slot">
      {children}
    </Collapsible>
  )
}
