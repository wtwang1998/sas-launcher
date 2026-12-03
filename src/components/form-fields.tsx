import { useT } from '../i18n/provider'

/** contract: A field's label, with a `*` that carries the required mark to sighted users. */
export function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  const t = useT()
  return (
    <span className="field-label">
      {label}
      {required && (
        <>
          <span className="required-mark" aria-hidden="true">
            *
          </span>
          <span className="visually-hidden">{t('form.requiredField')}</span>
        </>
      )}
    </span>
  )
}
