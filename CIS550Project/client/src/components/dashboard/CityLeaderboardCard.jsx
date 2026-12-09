import { useEffect, useState } from 'react'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import { getCityLeaderboard } from '../../api/queries'

const currency = (n) => `$${Math.round(Number(n)).toLocaleString()}`

const RankPill = ({ rank }) => (
  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-50 px-1.5 text-[11px] font-semibold text-primary-600">
    {rank}
  </span>
)

export default function CityLeaderboardCard({ state, year }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getCityLeaderboard({ state, censusYear: year }).then(({ data, error }) => {
      if (cancelled) return
      const sorted = [...data]
        .sort((a, b) => (a.income_band_match_rank ?? 0) - (b.income_band_match_rank ?? 0))
        .slice(0, 6)
      setRows(sorted)
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, year])

  return (
    <Card eyebrow="city_leaderboard" title="City leaderboard" subtitle={`Census year ${year}`}>
      {status === 'done' && error && <ErrorState message={error} />}
      {status === 'loading' && <LoadingState rows={5} />}
      {status === 'done' && !error && rows.length === 0 && <EmptyState message="No cities to rank for this state/year yet." />}
      {status === 'done' && rows.length > 0 && (
        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full text-sm min-w-[520px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-ink/40">
                <th className="pb-2 font-semibold">City</th>
                <th className="pb-2 font-semibold text-right">Avg. price</th>
                <th className="pb-2 font-semibold text-right">Median income</th>
                <th className="pb-2 font-semibold text-center">Afford.</th>
                <th className="pb-2 font-semibold text-center">Diversity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.city}>
                  <td className="py-2.5 font-medium text-ink">{r.city}</td>
                  <td className="py-2.5 text-right text-ink/70">{currency(r.avg_home_price)}</td>
                  <td className="py-2.5 text-right text-ink/70">{currency(r.local_median_income)}</td>
                  <td className="py-2.5 text-center"><RankPill rank={r.affordability_rank} /></td>
                  <td className="py-2.5 text-center"><RankPill rank={r.diversity_rank} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
