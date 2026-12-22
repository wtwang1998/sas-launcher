import { Check, ChevronDown } from 'lucide-react'
import { type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export type SelectMenuOption = { value: string; label: string; lang?: string }

export type SelectMenuProps = {
  id?: string
  value: string
  options: readonly SelectMenuOption[]
  onChange: (value: string) => void
  ariaLabel?: string
  ariaLabelledBy?: string
  ariaDescribedBy?: string
  disabled?: boolean
}

/**
 * contract: A custom pop-up button + listbox: the trigger stays focused while the
 * list is open, arrows move the active option, Enter/Space choose it, Escape closes
 * and returns focus, and the list lives on body so a clipping form or modal cannot cut it.
 */
export function SelectMenu({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  disabled = false,
}: SelectMenuProps) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const listId = useId()
  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined
  const optionId = (index: number) => `${listId}-option-${index}`

  function openMenu() {
    if (disabled || options.length === 0) return
    setActive(Math.max(selectedIndex, 0))
    setOpen(true)
  }

  function closeMenu(focusTrigger = false) {
    setOpen(false)
    if (focusTrigger) trigger.current?.focus()
  }

  function choose(index: number) {
    const option = options[index]
    if (!option) return
    if (option.value !== value) onChange(option.value)
    closeMenu(true)
  }

  useEffect(() => {
    if (!open) return
    const leave = (event: MouseEvent) => {
      const target = event.target as Node
      if (!root.current?.contains(target) && !menu.current?.contains(target)) setOpen(false)
    }
    window.addEventListener('mousedown', leave)
    return () => window.removeEventListener('mousedown', leave)
  }, [open])

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onScroll = (event: Event) => {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return
      close()
    }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])

  useEffect(() => {
    if (!open || active < 0) return
    document.getElementById(`${listId}-option-${active}`)?.scrollIntoView?.({ block: 'nearest' })
  }, [open, active, listId])

  useLayoutEffect(() => {
    if (!open) return
    const anchor = trigger.current
    const list = menu.current
    if (!anchor || !list) return
    const rect = anchor.getBoundingClientRect()
    const width = list.offsetWidth
    const height = list.offsetHeight
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight
    const left = Math.max(8, Math.min(rect.left, viewportWidth - width - 8))
    const fitsBelow = rect.bottom + 4 + height <= viewportHeight - 8
    const above = !fitsBelow && rect.top - 4 - height >= 8
    const rawTop = above ? rect.top - 4 - height : rect.bottom + 4
    const top = Math.max(8, Math.min(rawTop, Math.max(8, viewportHeight - height - 8)))
    list.style.setProperty('--select-left', `${left}px`)
    list.style.setProperty('--select-top', `${top}px`)
    list.style.setProperty('--select-min-width', `${rect.width}px`)
    list.dataset.placement = above ? 'up' : 'down'
  })

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault()
        event.stopPropagation()
        openMenu()
      }
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      event.stopPropagation()
      setActive((index) => Math.min(options.length - 1, index + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      event.stopPropagation()
      setActive((index) => Math.max(0, index - 1))
    } else if (event.key === 'Home') {
      event.preventDefault()
      event.stopPropagation()
      setActive(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      event.stopPropagation()
      setActive(options.length - 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      event.stopPropagation()
      choose(active)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      closeMenu(true)
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div className="select-menu" ref={root}>
      <button
        type="button"
        id={id}
        ref={trigger}
        className="select-menu-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        disabled={disabled}
        onClick={(event) => {
          event.stopPropagation()
          if (open) closeMenu()
          else openMenu()
        }}
        onKeyDown={onKeyDown}
      >
        <span className="select-menu-value">{selected?.label ?? ''}</span>
        <ChevronDown size={16} className="select-menu-chevron" aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div
            className="select-menu-list"
            ref={menu}
            role="listbox"
            id={listId}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
          >
            {options.map((option, index) => (
              <div
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={index === selectedIndex}
                className={index === active ? 'select-menu-option active' : 'select-menu-option'}
                title={option.label}
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    choose(index)
                  }
                }}
                onClick={() => choose(index)}
              >
                <Check size={14} className="select-menu-check" aria-hidden="true" />
                <span className="select-menu-option-label" lang={option.lang}>
                  {option.label}
                </span>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </div>
  )
}
