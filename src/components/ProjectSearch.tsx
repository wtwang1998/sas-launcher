import { Search, X } from 'lucide-react'
import { useRef } from 'react'
import { useT } from '../i18n/provider'

/** contract: The projects page owns the query; the search shell owns the single edge,
 *  the single focus colour and the clear affordance that empties the query. */
export function ProjectSearch({
  query,
  onChange,
  onClear,
}: {
  query: string
  onChange: (value: string) => void
  onClear: () => void
}) {
  const t = useT()
  const field = useRef<HTMLInputElement>(null)

  return (
    <div className="project-search">
      <Search className="project-search-icon" size={15} aria-hidden="true" />
      <input
        ref={field}
        type="search"
        className="project-search-field"
        aria-label={t('project.search')}
        placeholder={t('project.search')}
        value={query}
        onChange={(event) => onChange(event.target.value)}
      />
      {query !== '' && (
        <button
          type="button"
          className="icon-button search-clear"
          aria-label={t('common.clear')}
          onClick={() => {
            onClear()
            field.current?.focus()
          }}
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
