import { useEffect, useState } from 'react'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import { getCountyDemographics } from '../../api/queries'

const Stat = ({ label, value }) => (
  <div>
    <p className="text-[11px] uppercase tracking-wide text-ink/40 font-semibold">{label}</p>
    <p className="text-lg font-display text-ink mt-0.5">{value}</p>
  </div>
)

const RACE_SEGMENTS = [
  { key: 'avg_white_pct', label: 'White', color: 'bg-primary-500' },
  { key: 'avg_black_pct', label: 'Black', color: 'bg-accent' },
  { key: 'avg_hispanic_pct', label: 'Hispanic', color: 'bg-signal-watch' },
  { key: 'avg_asian_pct', label: 'Asian', color: 'bg-signal-safe' },
]

export default function CountyDemographicsCard({ state, year }) {
  const [status, setStatus] = useState('loading')
  const [county, setCounty] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getCountyDemographics({ state, censusYear: year }).then(({ data, error }) => {
      if (cancelled) return
      setCounty(data[0] || null)
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, year])

  return (
    <Card
      eyebrow="county_demographics"
      title="County snapshot"
      subtitle={county ? `${county.county} County, ${year}` : `${state}, ${year}`}
    >
      {status === 'done' && error && <ErrorState message={error} />}
      {status === 'loading' && <LoadingState rows={4} />}
      {status === 'done' && !error && !county && <EmptyState message="No census record for this state/year yet." />}
      {status === 'done' && county && (
        <div>
          <div className="grid grid-cols-2 gap-5 mb-6">
            <Stat label="Population" value={Number(county.total_population).toLocaleString()} />
            <Stat label="Median income" value={`$${Math.round(Number(county.avg_median_income)).toLocaleString()}`} />
            <Stat label="Poverty rate" value={`${county.avg_poverty_pct}%`} />
            <Stat label="Unemployment" value={`${county.avg_unemployment_pct}%`} />
          </div>

          <p className="text-[11px] uppercase tracking-wide text-ink/40 font-semibold mb-2">Racial composition</p>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-ink/5">
            {RACE_SEGMENTS.map((seg) => (
              <div key={seg.key} className={seg.color} style={{ width: `${county[seg.key] || 0}%` }} title={`${seg.label} ${county[seg.key]}%`} />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3">
            {RACE_SEGMENTS.map((seg) => (
              <span key={seg.key} className="flex items-center gap-1.5 text-xs text-ink/60">
                <span className={`h-2 w-2 rounded-full ${seg.color}`} />
                {seg.label} · {county[seg.key]}%
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}
