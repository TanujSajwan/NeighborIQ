import { useEffect, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import { getCrimeSeasonalityFull } from '../../api/queries'
import { countTick } from '../../utils/format'

const MONTH_ORDER = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const ABBR = { January: 'Jan', February: 'Feb', March: 'Mar', April: 'Apr', May: 'May', June: 'Jun', July: 'Jul', August: 'Aug', September: 'Sep', October: 'Oct', November: 'Nov', December: 'Dec' }

function TooltipCard({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2 shadow-cardHover text-xs min-w-[150px]">
      <p className="font-semibold text-ink mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex justify-between gap-4" style={{ color: p.color }}>
          <span>{p.name}</span><span className="font-semibold">{p.value.toLocaleString()}</span>
        </p>
      ))}
    </div>
  )
}

export default function CrimeSeasonalityPanel({ state, city, minYear, maxYear }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getCrimeSeasonalityFull({ state, city, minYear, maxYear }).then(({ data, error }) => {
      if (cancelled) return
      // Roll every city in the result up into one month-by-month series.
      const byMonth = new Map()
      for (const r of data) {
        const key = r.month
        const acc = byMonth.get(key) || { month: key, Violent: 0, 'Non-violent': 0, Total: 0 }
        acc.Violent += Number(r.violent_crimes) || 0
        acc['Non-violent'] += Number(r.non_violent_crimes) || 0
        acc.Total += Number(r.total_monthly_crimes) || 0
        byMonth.set(key, acc)
      }
      const ordered = MONTH_ORDER
        .filter((m) => byMonth.has(m))
        .map((m) => ({ ...byMonth.get(m), label: ABBR[m] }))
      setRows(ordered)
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, city, minYear, maxYear])

  const peak = rows.length
    ? rows.reduce((a, b) => (b.Total > a.Total ? b : a))
    : null

  return (
    <Card
      eyebrow="crime_seasonality"
      title="Crime seasonality"
      subtitle={`${city || state}, ${minYear}–${maxYear}`}
      action={
        peak && (
          <span className="text-xs font-semibold rounded-full px-2.5 py-1 bg-signal-watchSoft text-signal-watch">
            Peaks in {peak.month}
          </span>
        )
      }
    >
      {status === 'done' && error && <ErrorState message={error} />}
      {status === 'loading' && <LoadingState rows={5} />}
      {status === 'done' && !error && rows.length === 0 && (
        <EmptyState message="No crime records for that area and year range." hint="Try widening the years or clearing the city filter." />
      )}
      {status === 'done' && rows.length > 0 && (
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="crimePageViolent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C23B3B" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#C23B3B" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="crimePageNonViolent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#123C7A" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#123C7A" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#0F1B2D99' }} axisLine={{ stroke: '#E3E8F0' }} tickLine={false} />
            <YAxis tickFormatter={countTick} tick={{ fontSize: 11, fill: '#0F1B2D99' }} axisLine={false} tickLine={false} width={56} />
            <Tooltip content={<TooltipCard />} />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} iconType="circle" iconSize={8} />
            <Area type="monotone" dataKey="Non-violent" stroke="#123C7A" fill="url(#crimePageNonViolent)" strokeWidth={2} />
            <Area type="monotone" dataKey="Violent" stroke="#C23B3B" fill="url(#crimePageViolent)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Card>
  )
}
