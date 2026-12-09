import { useEffect, useState } from 'react'
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import { getCrimeTrendFull } from '../../api/queries'
import { countTick } from '../../utils/format'

function TooltipCard({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2 shadow-cardHover text-xs min-w-[170px]">
      <p className="font-semibold text-ink mb-1.5">{label}</p>
      <p className="flex justify-between gap-4 text-ink/70">
        <span>Total</span><span className="font-semibold text-ink">{row.total_incidents?.toLocaleString()}</span>
      </p>
      <p className="flex justify-between gap-4" style={{ color: '#C23B3B' }}>
        <span>Violent</span><span className="font-semibold">{row.violent_incidents?.toLocaleString()}</span>
      </p>
      <p className="flex justify-between gap-4" style={{ color: '#1C4A8C' }}>
        <span>Non-violent</span><span className="font-semibold">{row.non_violent_incidents?.toLocaleString()}</span>
      </p>
      {row.yoy_change != null && (
        <p className={`flex justify-between gap-4 mt-1.5 pt-1.5 border-t border-border font-semibold ${row.yoy_change < 0 ? 'text-signal-safe' : 'text-signal-high'}`}>
          <span>vs. prior year</span>
          <span>{row.yoy_change > 0 ? '+' : ''}{row.yoy_change.toLocaleString()}</span>
        </p>
      )}
    </div>
  )
}

// minYear/maxYear aren't sent to /crime_trend — the route always returns the
// full history. They stay in the signature so the panel refetches when the
// filter bar's window changes.
export default function CrimeTrendPanel({ state, city, minYear, maxYear }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getCrimeTrendFull({ state, city, minYear, maxYear }).then(({ data, error }) => {
      if (cancelled) return
      // The route returns every city in the state when no city filter is
      // set, so roll those up into one series per year for the chart.
      const byYear = new Map()
      for (const r of data) {
        const y = Number(r.year)
        const acc = byYear.get(y) || { year: y, total_incidents: 0, violent_incidents: 0, non_violent_incidents: 0 }
        acc.total_incidents += Number(r.total_incidents) || 0
        acc.violent_incidents += Number(r.violent_incidents) || 0
        acc.non_violent_incidents += Number(r.non_violent_incidents) || 0
        byYear.set(y, acc)
      }
      const merged = [...byYear.values()].sort((a, b) => a.year - b.year)
      // Recompute YoY off the rolled-up totals so it stays correct whether
      // we're looking at one city or the whole state.
      merged.forEach((r, i) => {
        r.prev_year_incidents = i > 0 ? merged[i - 1].total_incidents : null
        r.yoy_change = i > 0 ? r.total_incidents - merged[i - 1].total_incidents : null
      })
      setRows(merged)
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, city, minYear, maxYear])

  const latest = rows[rows.length - 1]
  const improving = latest?.yoy_change != null && latest.yoy_change < 0

  return (
    <Card
      eyebrow="crime_trend"
      title="Is it getting safer?"
      subtitle={`${city || state}, year over year`}
      action={
        latest?.yoy_change != null && (
          <span className={`text-xs font-semibold rounded-full px-2.5 py-1 ${improving ? 'bg-signal-safeSoft text-signal-safe' : 'bg-signal-highSoft text-signal-high'}`}>
            {improving ? '▼' : '▲'} {Math.abs(latest.yoy_change).toLocaleString()} vs. prior year
          </span>
        )
      }
    >
      {status === 'done' && error && <ErrorState message={error} />}
      {status === 'loading' && <LoadingState rows={5} />}
      {status === 'done' && !error && rows.length === 0 && (
        <EmptyState message="No multi-year trend for this area yet." hint="Try clearing the city filter to see the whole state." />
      )}
      {status === 'done' && rows.length > 0 && (
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F0" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#0F1B2D99' }} axisLine={{ stroke: '#E3E8F0' }} tickLine={false} />
            <YAxis tickFormatter={countTick} tick={{ fontSize: 11, fill: '#0F1B2D99' }} axisLine={false} tickLine={false} width={56} />
            <Tooltip content={<TooltipCard />} cursor={{ fill: '#0F1B2D08' }} />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} iconType="circle" iconSize={8} />
            <Bar dataKey="non_violent_incidents" name="Non-violent" stackId="a" fill="#1C4A8C" radius={[0, 0, 0, 0]} />
            <Bar dataKey="violent_incidents" name="Violent" stackId="a" fill="#C23B3B" radius={[3, 3, 0, 0]} />
            <Line type="monotone" dataKey="total_incidents" name="Total incidents" stroke="#0F1B2D" strokeWidth={2} dot={{ r: 3, fill: '#0F1B2D' }} />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </Card>
  )
}
