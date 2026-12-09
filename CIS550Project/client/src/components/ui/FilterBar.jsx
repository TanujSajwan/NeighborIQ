import { useState } from 'react'

const FIELD =
  'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-ink placeholder:text-ink/35 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors'
const LABEL = 'block text-xs font-semibold text-ink/50 mb-1.5 uppercase tracking-wide'

export default function FilterBar({ initialFilters, onApply, isLoading }) {
  const [draft, setDraft] = useState(initialFilters)

  const update = (key) => (e) => setDraft((d) => ({ ...d, [key]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    onApply(draft)
  }

  return (
    <form
      onSubmit={submit}
      className="bg-primary-700 rounded-xl2 shadow-cardHover p-5 md:p-6 grid grid-cols-1 md:grid-cols-[1.2fr_1.2fr_0.9fr_0.9fr_auto] gap-4 items-end"
    >
      <div>
        <label className={`${LABEL} !text-white/60`} htmlFor="state">State</label>
        <input id="state" className={FIELD} value={draft.state} onChange={update('state')} placeholder="Pennsylvania" required />
      </div>
      <div>
        <label className={`${LABEL} !text-white/60`} htmlFor="city">City</label>
        <input id="city" className={FIELD} value={draft.city} onChange={update('city')} placeholder="All cities" />
      </div>
      <div>
        <label className={`${LABEL} !text-white/60`} htmlFor="minyear">Crime data from</label>
        <input id="minyear" type="number" className={FIELD} value={draft.minYear} onChange={update('minYear')} />
      </div>
      <div>
        <label className={`${LABEL} !text-white/60`} htmlFor="maxyear">through</label>
        <input id="maxyear" type="number" className={FIELD} value={draft.maxYear} onChange={update('maxYear')} />
      </div>
      <button
        type="submit"
        disabled={isLoading}
        className="h-[38px] rounded-lg bg-white px-5 text-sm font-semibold text-primary-700 hover:bg-primary-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isLoading ? 'Scanning…' : 'Scan area'}
      </button>
    </form>
  )
}
