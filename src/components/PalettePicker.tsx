import type { PaletteId } from '../api'
import { useI18n } from '../i18n/provider'
import { Tooltip } from './Tooltip'

/**
 * why: The palette row. Eight swatches, each half accent and half the paper that
 * palette paints, because those are the only two things a palette can change.
 * Names alone made the choice invisible; the swatches are colour only, so a
 * swatch's name lives in its aria-label and in the bubble the shared `Tooltip`
 * hangs on the swatch itself -- text beside it moved the row every time the
 * selection changed, and a help button per swatch would add eight tab stops.
 *
 * Real radio inputs, not buttons with role="radio": the browser then gives the
 * group its own arrow-key behaviour, where the arrows move the selection
 * without adding a tab stop per swatch.
 */
export const PALETTE_IDS: readonly PaletteId[] = [
  'teal',
  'indigo',
  'violet',
  'ruby',
  'amber',
  'graphite',
  'paper',
  'contrast',
]

export type PalettePickerProps = {
  value: PaletteId
  label: string
  disabled?: boolean
  onChange: (palette: PaletteId) => void
}

export function PalettePicker({ value, label, disabled = false, onChange }: PalettePickerProps) {
  const { t } = useI18n()
  const names: Record<PaletteId, string> = {
    teal: t('settings.paletteTeal'),
    indigo: t('settings.paletteIndigo'),
    violet: t('settings.paletteViolet'),
    ruby: t('settings.paletteRuby'),
    amber: t('settings.paletteAmber'),
    graphite: t('settings.paletteGraphite'),
    paper: t('settings.palettePaper'),
    contrast: t('settings.paletteContrast'),
  }

  return (
    <div className="palette-picker">
      <div className="palette-swatches" role="radiogroup" aria-label={label}>
        {PALETTE_IDS.map((id) => (
          <Tooltip key={id} title={names[id]}>
            <input
              type="radio"
              name="palette"
              value={id}
              aria-label={names[id]}
              checked={id === value}
              disabled={disabled}
              data-palette-id={id}
              className="palette-swatch"
              onChange={() => onChange(id)}
            />
          </Tooltip>
        ))}
      </div>
    </div>
  )
}
