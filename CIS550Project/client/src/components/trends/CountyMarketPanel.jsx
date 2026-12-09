import { useEffect, useState } from 'react'
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { getCountyMarketProfile } from '../../api/queries'
import Card from '../ui/Card'
import EmptyState from '../ui/EmptyState'
import LoadingState from '../ui/LoadingState'
import ErrorState from '../ui/ErrorState'

const money = (n) => `$${Math.round(Number(n ?? 0)).toLocaleString()}`
const compact = (n) => {
  const v = Number(n ?? 0)
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1_000) return `$${Math.round(v / 1_000)}k`
  return `$${v}`
}

function ScatterTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const r = payload[0].payload
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2 shadow-cardHover text-xs min-w-[180px]">
      <p className="font-semibold text-ink mb-1.5">{r.county} County</p>
      <p className="flex justify-between gap-4 text-ink/70"><span>Median income</span><span className="font-semibold text-ink">{money(r.median_income)}</span></p>
      <p className="flex justify-between gap-4 text-ink/70"><span>Avg. listing</span><span className="font-semibold text-ink">{money(r.avg_listing_price)}</span></p>
      <p className="flex justify-between gap-4 text-ink/70"><span>Listings</span><span className="font-semibold text-ink">{Number(r.total_listings ?? 0).toLocaleString()}</span></p>
      <p className="flex justify-between gap-4 text-ink/70"><span>Poverty</span><span className="font-semibold text-ink">{r.poverty_pct}%</span></p>
    </div>
  )
}

export default function CountyMarketPanel({ state, censusYear }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getCountyMarketProfile({ state, censusYear }).then(({ data, error }) => {
      if (cancelled) return
      setRows(data)
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, censusYear])

  // Only counties that actually have listings can be plotted meaningfully.
  const plotted = rows
    .filter((r) => Number(r.avg_listing_price) > 0 && Number(r.median_income) > 0)
    .map((r) => ({
      ...r,
      median_income: Number(r.median_income),
      avg_listing_price: Number(r.avg_listing_price),
      total_listings: Number(r.total_listings) || 0,
    }))

  const tableRows = [...rows]
    .filter((r) => Number(r.avg_listing_price) > 0)
    .sort((a, b) => Number(b.avg_listing_price) - Number(a.avg_listing_price))
    .slice(0, 10)

  return (
    <Card
      eyebrow="county_market_profile"
      title="County market profile"
      subtitle="Real estate activity joined against the demographic picture, by county"
    >
      {status === 'done' && error && <ErrorState message={error} />}
      {status === 'loading' && <LoadingState rows={6} />}
      {status === 'done' && !error && rows.length === 0 && <EmptyState message="No county profile data for this state and year." />}

      {status === 'done' && plotted.length > 0 && (
        <>
          <p className="text-[11px] uppercase tracking-wide text-ink/40 font-semibold mb-3">
            Median income vs. average listing price
          </p>
          <ResponsiveContainer width="100%" height={260}>
            <ScatterChart margin={{ left: 4, right: 12, top: 8, bottom: 12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F0" />
              <XAxis
                type="number"
                dataKey="median_income"
                name="Median income"
                tickFormatter={compact}
                tick={{ fontSize: 11, fill: '#0F1B2D99' }}
                axisLine={{ stroke: '#E3E8F0' }}
                tickLine={false}
                label={{ value: 'Median household income', position: 'insideBottom', offset: -8, fontSize: 11, fill: '#0F1B2D66' }}
              />
              <YAxis
                type="number"
                dataKey="avg_listing_price"
                name="Avg. listing price"
                tickFormatter={compact}
                tick={{ fontSize: 11, fill: '#0F1B2D99' }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <ZAxis type="number" dataKey="total_listings" range={[60, 400]} name="Listings" />
              <Tooltip content={<ScatterTooltip />} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter data={plotted} fill="#1C4A8C" fillOpacity={0.55} />
            </ScatterChart>
          </ResponsiveContainer>
          <p className="text-xs text-ink/45 mt-2">
            Each bubble is a county; bigger bubbles carry more active listings.
          </p>
        </>
      )}

      {status === 'done' && tableRows.length > 0 && (
        <div className="mt-6 overflow-x-auto -mx-6 px-6 scrollbar-thin">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-ink/40 border-b border-border">
                <th className="pb-2 font-semibold text-left">County</th>
                <th className="pb-2 font-semibold text-right">Listings</th>
                <th className="pb-2 font-semibold text-right">Avg. price</th>
                <th className="pb-2 font-semibold text-right">Price range</th>
                <th className="pb-2 font-semibold text-right">Avg. sqft</th>
                <th className="pb-2 font-semibold text-right">$/sqft</th>
                <th className="pb-2 font-semibold text-right">Poverty</th>
                <th className="pb-2 font-semibold text-right">Unemp.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tableRows.map((r, i) => (
                <tr key={`${r.county}-${i}`} className="hover:bg-primary-50/40 transition-colors">
                  <td className="py-2.5 font-medium text-ink">{r.county}</td>
                  <td className="py-2.5 text-right text-ink/70">{Number(r.total_listings ?? 0).toLocaleString()}</td>
                  <td className="py-2.5 text-right font-semibold text-ink">{money(r.avg_listing_price)}</td>
                  <td className="py-2.5 text-right text-ink/55 text-xs">
                    {compact(r.min_listing_price)}–{compact(r.max_listing_price)}
                  </td>
                  <td className="py-2.5 text-right text-ink/70">{Math.round(Number(r.avg_house_size ?? 0)).toLocaleString()}</td>
                  <td className="py-2.5 text-right text-ink/70">{money(r.avg_price_per_sqft)}</td>
                  <td className="py-2.5 text-right text-ink/70">{r.poverty_pct}%</td>
                  <td className="py-2.5 text-right text-ink/70">{r.unemployment_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
