import type { ReactNode } from 'react'
import { MOTION } from '../lib/motion'
import { Collapsible } from './Collapsible'

/**
 * why: A permanent slot for a notice. After the notice clears, the slot keeps one
 * frame to collapse the banner's height before unmounting, so even the disappearance
 * is gradual: the page never has a whole bar yanked out between two frames.
 *
 * The slot itself stays, so the page never reflows twice for one notice.
 */
export function NoticeArea({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <Collapsible open={open} duration={MOTION.dialog} className="notice-slot">
      {children}
    </Collapsible>
  )
}
