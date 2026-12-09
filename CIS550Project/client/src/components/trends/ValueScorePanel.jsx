import { useEffect, useState } from 'react'
import { getBangForBuck } from '../../api/queries'
import Card from '../ui/Card'
import EmptyState from '../ui/EmptyState'
import LoadingState from '../ui/LoadingState'
import ErrorState from '../ui/ErrorState'

const money = (n) => `$${Math.round(Number(n ?? 0)).toLocaleString()}`

function scoreTone(score) {
  if (score >= 70) return { bar: 'bg-signal-safe', text: 'text-signal-safe' }
  if (score >= 45) return { bar: 'bg-signal-watch', text: 'text-signal-watch' }
  return { bar: 'bg-primary-300', text: 'text-primary-600' }
}

export default function ValueScorePanel({ state, city, minYear, maxYear, censusYear, minPrice, maxPrice }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getBangForBuck({ state, city, minYear, maxYear, censusYear, minPrice, maxPrice }).then(({ data, error }) => {
      if (cancelled) return
      const sorted = [...data]
        .sort((a, b) => Number(b.bang_for_buck_score ?? 0) - Number(a.bang_for_buck_score ?? 0))
        .slice(0, 8)
      setRows(sorted)
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, city, minYear, maxYear, censusYear, minPrice, maxPrice])

  return (
    <Card
      eyebrow="bang_for_buck"
      title="Best bang for your buck"
      subtitle="A 0–100 blend of price, safety, house size, and lot size — higher is better value"
    >
      {status === 'done' && error && <ErrorState message={error} />}
      {status === 'loading' && <LoadingState rows={6} />}
      {status === 'done' && !error && rows.length === 0 && (
        <EmptyState message="No cities scored for this range." hint="Try widening the price range." />
      )}
      {status === 'done' && rows.length > 0 && (
        <ul className="space-y-4">
          {rows.map((r, i) => {
            const score = Number(r.bang_for_buck_score ?? 0)
            const tone = scoreTone(score)
            return (
              <li key={`${r.city}-${i}`}>
                <div className="flex items-baseline justify-between gap-3 mb-1.5">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="text-[11px] font-semibold text-ink/30 tabular-nums w-4 shrink-0">{i + 1}</span>
                    <span className="text-sm font-semibold text-ink truncate">{r.city}</span>
                  </div>
                  <span className={`text-sm font-semibold tabular-nums shrink-0 ${tone.text}`}>
                    {score.toFixed(1)}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-ink/5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${tone.bar} transition-all duration-500`}
                    style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1.5 text-xs text-ink/50">
                  <span>{money(r.avg_property_price)} avg</span>
                  <span>{Math.round(Number(r.avg_house_size ?? 0)).toLocaleString()} sqft</span>
                  <span>{money(r.price_per_sqft)}/sqft</span>
                  {r.avg_lot_acreage != null && <span>{Number(r.avg_lot_acreage).toFixed(2)} acres</span>}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
