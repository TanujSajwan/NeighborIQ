import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import { getCrimeTrend } from '../../api/queries'
import { countTick } from '../../utils/format'

function TooltipCard({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2 shadow-cardHover text-xs">
      <p className="font-semibold text-ink mb-1">{label}</p>
      <p className="text-primary-600">Total incidents: <span className="font-semibold">{payload[0].value.toLocaleString()}</span></p>
    </div>
  )
}

export default function CrimeTrendCard({ state, city }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getCrimeTrend({ state, city }).then(({ data, error }) => {
      if (cancelled) return
      setRows([...data].sort((a, b) => a.year - b.year))
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, city])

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
      {status === 'loading' && <LoadingState rows={4} />}
      {status === 'done' && !error && rows.length === 0 && <EmptyState message="No multi-year trend for this area yet." />}
      {status === 'done' && rows.length > 0 && (
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F0" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#0F1B2D99' }} axisLine={{ stroke: '#E3E8F0' }} tickLine={false} />
            <YAxis tickFormatter={countTick} tick={{ fontSize: 11, fill: '#0F1B2D99' }} axisLine={false} tickLine={false} width={56} />
            <Tooltip content={<TooltipCard />} />
            <Line type="monotone" dataKey="total_incidents" stroke="#123C7A" strokeWidth={2.5} dot={{ r: 3, fill: '#123C7A' }} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Card>
  )
}
