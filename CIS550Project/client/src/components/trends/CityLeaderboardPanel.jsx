import { useEffect, useMemo, useState } from 'react'
import { getCityLeaderboardFull } from '../../api/queries'
import Card from '../ui/Card'
import EmptyState from '../ui/EmptyState'
import LoadingState from '../ui/LoadingState'
import ErrorState from '../ui/ErrorState'

const money = (n) => `$${Math.round(Number(n ?? 0)).toLocaleString()}`

const CATEGORIES = [
  { key: 'affordability_rank', label: 'Most affordable' },
  { key: 'diversity_rank', label: 'Most diverse' },
  { key: 'income_band_match_rank', label: 'Fits my income' },
]

const RankPill = ({ rank, highlighted }) => (
  <span
    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${
      highlighted ? 'bg-primary-600 text-white' : 'bg-primary-50 text-primary-600'
    }`}
  >
    {rank ?? '—'}
  </span>
)

export default function CityLeaderboardPanel({ state, censusYear, targetIncome }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)
  const [category, setCategory] = useState('affordability_rank')

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getCityLeaderboardFull({ state, censusYear, targetIncome }).then(({ data, error }) => {
      if (cancelled) return
      setRows(data)
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, censusYear, targetIncome])

  const sorted = useMemo(
    () => [...rows].sort((a, b) => Number(a[category] ?? 0) - Number(b[category] ?? 0)).slice(0, 10),
    [rows, category],
  )

  return (
    <Card
      eyebrow="city_leaderboard"
      title="City leaderboard"
      subtitle={`Census year ${censusYear}`}
      action={
        <div className="flex gap-1 rounded-lg bg-ink/[0.04] p-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                category === c.key ? 'bg-white text-primary-700 shadow-sm' : 'text-ink/50 hover:text-ink/75'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      }
    >
      {status === 'done' && error && <ErrorState message={error} />}
      {status === 'loading' && <LoadingState rows={6} />}
      {status === 'done' && !error && sorted.length === 0 && <EmptyState message="No cities to rank for this state and year." />}
      {status === 'done' && sorted.length > 0 && (
        <div className="overflow-x-auto -mx-6 px-6 scrollbar-thin">
          <table className="w-full text-sm min-w-[620px]">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-ink/40 border-b border-border">
                <th className="pb-2 font-semibold text-left">City</th>
                <th className="pb-2 font-semibold text-right">Avg. home price</th>
                <th className="pb-2 font-semibold text-right">Median income</th>
                <th className="pb-2 font-semibold text-right">Diversity score</th>
                <th className="pb-2 font-semibold text-center">Afford.</th>
                <th className="pb-2 font-semibold text-center">Diversity</th>
                <th className="pb-2 font-semibold text-center">Income fit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sorted.map((r, i) => (
                <tr key={`${r.city}-${i}`} className="hover:bg-primary-50/40 transition-colors">
                  <td className="py-2.5 font-medium text-ink">{r.city}</td>
                  <td className="py-2.5 text-right text-ink/70">{money(r.avg_home_price)}</td>
                  <td className="py-2.5 text-right text-ink/70">{money(r.local_median_income)}</td>
                  <td className="py-2.5 text-right text-ink/70">{Number(r.diversity_score ?? 0).toFixed(1)}</td>
                  <td className="py-2.5 text-center">
                    <RankPill rank={r.affordability_rank} highlighted={category === 'affordability_rank'} />
                  </td>
                  <td className="py-2.5 text-center">
                    <RankPill rank={r.diversity_rank} highlighted={category === 'diversity_rank'} />
                  </td>
                  <td className="py-2.5 text-center">
                    <RankPill rank={r.income_band_match_rank} highlighted={category === 'income_band_match_rank'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
