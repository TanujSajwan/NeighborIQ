import { useEffect, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import { getCrimeSeasonality } from '../../api/queries'
import { countTick } from '../../utils/format'

const MONTH_ABBR = { January: 'Jan', February: 'Feb', March: 'Mar', April: 'Apr', May: 'May', June: 'Jun', July: 'Jul', August: 'Aug', September: 'Sep', October: 'Oct', November: 'Nov', December: 'Dec' }

function TooltipCard({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2 shadow-cardHover text-xs">
      <p className="font-semibold text-ink mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: <span className="font-semibold">{p.value.toLocaleString()}</span>
        </p>
      ))}
    </div>
  )
}

export default function CrimeSeasonalityCard({ state, city, minYear, maxYear }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getCrimeSeasonality({ state, city, minYear, maxYear }).then(({ data, error }) => {
      if (cancelled) return
      setRows(data)
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, city, minYear, maxYear])

  const chartData = rows
    .filter((r) => !city || r.city?.toLowerCase() === city.toLowerCase())
    .map((r) => ({
      month: MONTH_ABBR[r.month] || r.month,
      fullMonth: r.month,
      Violent: Number(r.violent_crimes) || 0,
      'Non-violent': Number(r.non_violent_crimes) || 0,
    }))

  // Busiest month by the same totals the chart plots, matching the badge on
  // the Crime page's seasonality panel.
  const peak = chartData.length
    ? chartData.reduce((a, b) =>
      (b.Violent + b['Non-violent'] > a.Violent + a['Non-violent'] ? b : a))
    : null

  return (
    <Card
      eyebrow="crime_seasonality"
      title="Crime seasonality"
      subtitle={`${city || state}, month-over-month`}
      action={
        peak && (
          <span className="text-xs font-semibold rounded-full px-2.5 py-1 bg-signal-watchSoft text-signal-watch">
            Peaks in {peak.fullMonth}
          </span>
        )
      }
    >
      {status === 'done' && error && <ErrorState message={error} />}
      {status === 'loading' && <LoadingState rows={4} />}
      {status === 'done' && !error && chartData.length === 0 && (
        <EmptyState message="No crime records for that area/range." hint="Try widening the year range or clearing the city filter." />
      )}
      {status === 'done' && chartData.length > 0 && (
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={chartData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="violentFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C23B3B" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#C23B3B" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="nonviolentFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#123C7A" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#123C7A" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F0" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#0F1B2D99' }} axisLine={{ stroke: '#E3E8F0' }} tickLine={false} />
            <YAxis tickFormatter={countTick} tick={{ fontSize: 11, fill: '#0F1B2D99' }} axisLine={false} tickLine={false} width={56} />
            <Tooltip content={<TooltipCard />} />
            <Area type="monotone" dataKey="Non-violent" stroke="#123C7A" fill="url(#nonviolentFill)" strokeWidth={2} />
            <Area type="monotone" dataKey="Violent" stroke="#C23B3B" fill="url(#violentFill)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Card>
  )
}
