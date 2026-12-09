import { useState } from 'react'

const FIELD =
  'w-full rounded-lg border border-white/15 bg-white/95 px-3 py-2 text-sm text-ink placeholder:text-ink/35 focus:border-primary-300 focus:ring-1 focus:ring-primary-300 transition-colors'
const LABEL = 'block text-xs font-semibold text-white/60 mb-1.5 uppercase tracking-wide'

/**
 * Page-level filter bar. Each page passes a `fields` array describing what
 * it wants filterable, so Crime and Trends can ask for different inputs
 * without us forking the component.
 *
 * field: { key, label, type?, placeholder?, span? }
 */
export default function PageFilterBar({ fields, initialValues, onApply, isLoading, submitLabel = 'Apply' }) {
  const [draft, setDraft] = useState(initialValues)

  const update = (key) => (e) => setDraft((d) => ({ ...d, [key]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    onApply(draft)
  }

  return (
    <form
      onSubmit={submit}
      className="bg-primary-700 rounded-xl2 shadow-cardHover p-5 md:p-6 flex flex-wrap gap-4 items-end"
    >
      {fields.map((f) => (
        <div key={f.key} className={f.span || 'flex-1 min-w-[140px]'}>
          <label className={LABEL} htmlFor={f.key}>{f.label}</label>
          <input
            id={f.key}
            type={f.type || 'text'}
            className={FIELD}
            value={draft[f.key] ?? ''}
            onChange={update(f.key)}
            placeholder={f.placeholder}
            required={f.required}
          />
        </div>
      ))}
      <button
        type="submit"
        disabled={isLoading}
        className="h-[38px] rounded-lg bg-white px-5 text-sm font-semibold text-primary-700 hover:bg-primary-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
      >
        {isLoading ? 'Loading…' : submitLabel}
      </button>
    </form>
  )
}
