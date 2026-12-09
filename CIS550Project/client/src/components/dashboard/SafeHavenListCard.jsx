import { useEffect, useState } from 'react'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import SignalBadge from '../ui/SignalBadge'
import { getSafeHavenSearch } from '../../api/queries'

const currency = (n) => `$${Number(n).toLocaleString()}`

function signalFor(index, total) {
  if (total <= 1) return 'safe'
  const pct = index / (total - 1)
  if (pct <= 0.33) return 'safe'
  if (pct <= 0.66) return 'watch'
  return 'high'
}

export default function SafeHavenListCard({ state, city }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getSafeHavenSearch({ state, city }).then(({ data, error }) => {
      if (cancelled) return
      const sorted = [...data].sort((a, b) => (a.safe_haven_rank ?? 0) - (b.safe_haven_rank ?? 0)).slice(0, 6)
      setRows(sorted)
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, city])

  return (
    <Card
      eyebrow="safe_haven_search"
      title="Safe Haven matches"
      subtitle="Ranked by lowest crime rate per capita, then price"
    >
      {status === 'done' && error && <ErrorState message={error} />}
      {status === 'loading' && <LoadingState rows={5} />}
      {status === 'done' && !error && rows.length === 0 && (
        <EmptyState message="No listings matched." hint="Broaden the budget or size filters once this route is live." />
      )}
      {status === 'done' && rows.length > 0 && (
        <ul className="divide-y divide-border -mx-6">
          {rows.map((r, i) => (
            <li key={`${r.real_estate_id ?? r.city}-${i}`} className="px-6 py-3.5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink truncate">
                  {r.city}{r.zips ? `, ${r.zips}` : ''} <span className="text-ink/40 font-normal">· {r.neighborhood_county} County</span>
                </p>
                <p className="text-xs text-ink/50 mt-0.5">
                  {r.bed} bd · {r.bath} ba · {Number(r.sqft).toLocaleString()} sqft
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-semibold text-ink">{currency(r.property_price)}</p>
                <div className="mt-1">
                  <SignalBadge level={signalFor(i, rows.length)} size="sm" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
