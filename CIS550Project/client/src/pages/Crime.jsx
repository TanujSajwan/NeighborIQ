import { useEffect, useState } from 'react'
import { getCrimeStats } from '../api/queries'
import usePendingRequests from '../api/usePendingRequests'
import CrimeRateTable from '../components/crime/CrimeRateTable'
import CrimeSeasonalityPanel from '../components/crime/CrimeSeasonalityPanel'
import CrimeTrendPanel from '../components/crime/CrimeTrendPanel'
import PageFilterBar from '../components/ui/PageFilterBar'
import PageHeader from '../components/ui/PageHeader'

const CENSUS_YEAR = 2017

const DEFAULTS = {
  state: 'Pennsylvania',
  city: '',
  minYear: 2010,
  maxYear: 2014,
}

const FIELDS = [
  { key: 'state', label: 'State', placeholder: 'Pennsylvania', required: true, span: 'flex-[1.4] min-w-[160px]' },
  { key: 'city', label: 'City', placeholder: 'All cities', span: 'flex-[1.4] min-w-[160px]' },
  { key: 'minYear', label: 'From year', type: 'number', span: 'flex-1 min-w-[110px]' },
  { key: 'maxYear', label: 'To year', type: 'number', span: 'flex-1 min-w-[110px]' },
]

function StatTile({ label, value, hint, tone = 'default' }) {
  const toneClass = {
    default: 'text-ink',
    safe: 'text-signal-safe',
    high: 'text-signal-high',
  }[tone]
  return (
    <div className="bg-white border border-border rounded-xl2 shadow-card px-5 py-4">
      <p className="text-[11px] uppercase tracking-wide text-ink/40 font-semibold">{label}</p>
      <p className={`font-display text-2xl mt-1 ${toneClass}`}>{value}</p>
      {hint && <p className="text-xs text-ink/45 mt-0.5">{hint}</p>}
    </div>
  )
}

/**
 * Summary strip across the top. Reuses crime_stats (Query 2) since it
 * already carries totals and per-capita rates for every city in the
 * state — no extra endpoint needed.
 */
function CrimeSummary({ state, city, minYear, maxYear }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getCrimeStats({ state, city, minYear, maxYear, censusYear: CENSUS_YEAR }).then(({ data }) => {
      if (cancelled) return
      setRows(data)
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [state, city, minYear, maxYear])

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white border border-border rounded-xl2 shadow-card px-5 py-4 animate-pulse">
            <div className="h-3 w-20 rounded bg-ink/[0.06]" />
            <div className="h-6 w-24 rounded bg-ink/[0.06] mt-2" />
          </div>
        ))}
      </div>
    )
  }

  if (!rows.length) return null

  const totalCrimes = rows.reduce((s, r) => s + (Number(r.city_total_crimes) || 0), 0)
  const rated = rows.filter((r) => Number(r.crimes_per_1k_residents) > 0)
  const safest = rated.length
    ? rated.reduce((a, b) => (Number(b.crimes_per_1k_residents) < Number(a.crimes_per_1k_residents) ? b : a))
    : null
  const highest = rated.length
    ? rated.reduce((a, b) => (Number(b.crimes_per_1k_residents) > Number(a.crimes_per_1k_residents) ? b : a))
    : null

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <StatTile label="Cities tracked" value={rows.length.toLocaleString()} hint={`in ${state}`} />
      <StatTile label="Total incidents" value={totalCrimes.toLocaleString()} hint={`${minYear}\u2013${maxYear}`} />
      <StatTile
        label="Lowest rate"
        value={safest ? safest.city : '\u2014'}
        hint={safest ? `${Number(safest.crimes_per_1k_residents).toFixed(2)} per 1k` : undefined}
        tone="safe"
      />
      <StatTile
        label="Highest rate"
        value={highest ? highest.city : '\u2014'}
        hint={highest ? `${Number(highest.crimes_per_1k_residents).toFixed(2)} per 1k` : undefined}
        tone="high"
      />
    </div>
  )
}

export default function Crime() {
  const [filters, setFilters] = useState(DEFAULTS)
  const isApplying = usePendingRequests()

  const handleApply = (draft) => setFilters(draft)

  return (
    <div className="max-w-7xl">
      <PageHeader
        eyebrow="/Crime"
        title="Crime, over time and through the year."
        description="Raw incident counts don't tell you much on their own — a big city will always post big numbers. This page normalizes crime against county population, tracks whether an area is improving or deteriorating year over year, and surfaces the seasonal pattern underneath it all."
      />

      <div className="mb-6">
        <PageFilterBar
          fields={FIELDS}
          initialValues={DEFAULTS}
          onApply={handleApply}
          isLoading={isApplying}
          submitLabel="Update view"
        />
      </div>

      <CrimeSummary
        state={filters.state}
        city={filters.city}
        minYear={filters.minYear}
        maxYear={filters.maxYear}
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        <CrimeTrendPanel
          state={filters.state}
          city={filters.city}
          minYear={filters.minYear}
          maxYear={filters.maxYear}
        />
        <CrimeSeasonalityPanel
          state={filters.state}
          city={filters.city}
          minYear={filters.minYear}
          maxYear={filters.maxYear}
        />
      </div>

      <CrimeRateTable
        state={filters.state}
        city={filters.city}
        minYear={filters.minYear}
        maxYear={filters.maxYear}
        censusYear={CENSUS_YEAR}
      />
    </div>
  )
}
