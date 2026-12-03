import { useId } from 'react'

export type AppMarkProps = {
  /** constraint: Pixel size both hosts ask for; the square viewBox keeps the panes proportional. */
  size?: number
  className?: string
}

/**
 * why: One geometry for the brand mark, shared by the sidebar and the About page, so a
 * change to the panes lands in both. The fills come from `--mark-back` and `--mark-front`,
 * which flip with the appearance instead of following the palette accent.
 *
 * why: The mask id has to be unique per instance, because both hosts are mounted at the
 * same time and a literal id would leave the second mark pointing at the first mask.
 * `useId` supplies the uniqueness; reducing it to word characters keeps the fragment
 * valid inside `url(#...)`.
 */
export function AppMark({ size = 30, className }: AppMarkProps) {
  const mask = `${useId().replace(/\W/g, '')}-gap`
  return (
    <svg
      className={className ? `app-mark ${className}` : 'app-mark'}
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
    >
      {/* The mask cuts the gutter between the panes: their rounded corners overlap
          along a diagonal, and drawn straight the edges would show through. */}
      <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
        <rect width="100" height="100" fill="#fff" />
        <rect x="17.5" y="31.5" width="67" height="53" rx="12" fill="#000" />
        <rect x="21" y="35" width="60" height="46" rx="8.5" fill="#fff" />
        <rect x="2.5" y="46.5" width="67" height="53" rx="12" fill="#000" />
        <rect x="6" y="50" width="60" height="46" rx="8.5" fill="#fff" />
      </mask>
      <g mask={`url(#${mask})`}>
        <rect x="36" y="20" width="60" height="46" rx="8.5" fill="var(--mark-back)" />
        <rect x="21" y="35" width="60" height="46" rx="8.5" fill="var(--mark-back)" />
        <rect x="6" y="50" width="60" height="46" rx="8.5" fill="var(--mark-front)" />
      </g>
    </svg>
  )
}
