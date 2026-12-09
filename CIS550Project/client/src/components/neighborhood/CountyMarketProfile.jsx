import { useEffect, useMemo, useState } from 'react'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import SignalBadge from '../ui/SignalBadge'
import { getCountyMarketProfile } from '../../api/queries'

const num = (n) => Number(n ?? 0)
const int = (n) => num(n).toLocaleString()

// Thresholds are relative to the rows we got back, not absolute — a
// "safe" read here means low compared to the rest of the state.
function levelFor(rate, max) {
    if (!max) return 'safe'
    const pct = rate / max
    if (pct <= 0.25) return 'safe'
    if (pct <= 0.6) return 'watch'
    return 'high'
}

const COLUMNS = [
    { key: 'state', label: 'State', align: 'left' },
    { key: 'county', label: 'County', align: 'left' },
    { key: 'median_income', label: 'Median Income', align: 'right' },
    { key: 'poverty_pct', label: 'Poverty', align: 'right' },
    { key: 'unemployment_pct', label: 'Unemployment', align: 'right' },
    { key: 'white_pct', label: 'White', align: 'right' },
    { key: 'black_pct', label: 'Black', align: 'right' },
    { key: 'hispanic_pct', label: 'Hispanic', align: 'right' },
    { key: 'asian_pct', label: 'Asian', align: 'right' },
    { key: 'total_listings', label: 'Total Listings', align: 'right' },
    { key: 'avg_listing_price', label: 'Avg. Listing Price', align: 'right' },
    { key: 'min_listing_price', label: 'Min. Listing Price', align: 'right' },
    { key: 'max_listing_price', label: 'Max. Listing Price', align: 'right' },
    { key: 'avg_house_size', label: 'Avg. House Size', align: 'right' },
    { key: 'avg_price_per_sqft', label: 'Avg. Price Per SQFT', align: 'right' }
]

export default function CountyMarketProfile({ state, county, censusYear }) {
    const [status, setStatus] = useState('loading')
    const [rows, setRows] = useState([])
    const [error, setError] = useState(null)
    const [sort, setSort] = useState({ key: 'median_income', dir: 'asc' })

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
        // Keyed on what the request actually uses. This used to list `county`,
        // which isn't sent to the API, and omit `censusYear`, which is — so
        // changing the census year never refetched, and changing the county
        // refetched identical rows.
    }, [state, censusYear])

    const maxRate = useMemo(
        () => rows.reduce((m, r) => Math.max(m, num(r.median_income)), 0),
        [rows],
    )

    const filtered = useMemo(
        () => county ? rows.filter(r => String(r.county).toLowerCase() === county.toLowerCase()) : rows,
        [rows, county],
    )

    // Depends on `filtered`, not `rows` — with `rows` in the dependency list
    // this never recomputed when the county changed, so picking a new city on
    // the page left the previous county's rows on screen.
    const sorted = useMemo(() => {
        const out = [...filtered]
        out.sort((a, b) => {
            const av = a[sort.key], bv = b[sort.key]
            const cmp = typeof av === 'string'
                ? String(av).localeCompare(String(bv))
                : num(av) - num(bv)
            return sort.dir === 'asc' ? cmp : -cmp
        })
        return out
    }, [filtered, sort])

    const toggleSort = (key) =>
        setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))

    return (
        <Card
            eyebrow="county_market_profile"
            title={`County Market Profiling`}
            subtitle="Ranked by median income"
        >
            {status === 'done' && error && <ErrorState message={error} />}
            {status === 'loading' && <LoadingState rows={6} />}
            {status === 'done' && !error && sorted.length === 0 && (
                <EmptyState message="No county data for this area yet." hint="Check that the census year has matching population data." />
            )}
            {status === 'done' && sorted.length > 0 && (
                <div className="overflow-x-auto -mx-6 px-6 scrollbar-thin">
                    <table className="w-full text-sm min-w-[1600px]">
                        <thead>
                            <tr className="text-[11px] uppercase tracking-wide text-ink/40 border-b border-border">
                                {COLUMNS.map((c) => (
                                    <th
                                        key={c.key}
                                        // See PropertySearch: sortable headers need to be real
                                        // buttons so they're reachable by keyboard, with aria-sort
                                        // carrying the current direction.
                                        aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                                        className={`pb-2 font-semibold ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleSort(c.key)}
                                            className={`inline-flex items-center gap-1 font-semibold uppercase tracking-wide select-none hover:text-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded transition-colors ${c.align === 'right' ? 'flex-row-reverse' : ''}`}
                                        >
                                            {c.label}
                                            {sort.key === c.key && (
                                                <span aria-hidden="true" className="text-primary-500">{sort.dir === 'asc' ? '▲' : '▼'}</span>
                                            )}
                                        </button>
                                    </th>
                                ))}
                                <th className="pb-2 font-semibold text-right">Signal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {sorted.map((r, i) => (
                                <tr key={`${r.county}-${r.median_income}-${i}`} className="hover:bg-primary-50/40 transition-colors">
                                    <td className="py-2.5 font-medium text-ink">{r.state}</td>
                                    <td className="py-2.5 text-ink/60">{r.county}</td>
                                    <td className="py-2.5 text-right font-semibold text-ink">${int(r.median_income)}</td>
                                    <td className="py-2.5 text-right text-ink/70">{num(r.poverty_pct).toFixed(1)}%</td>
                                    <td className="py-2.5 text-right text-ink/70">{num(r.unemployment_pct).toFixed(1)}%</td>
                                    <td className="py-2.5 text-right text-ink/70">{num(r.white_pct).toFixed(1)}%</td>
                                    <td className="py-2.5 text-right text-ink/70">{num(r.black_pct).toFixed(1)}%</td>
                                    <td className="py-2.5 text-right text-ink/70">{num(r.hispanic_pct).toFixed(1)}%</td>
                                    <td className="py-2.5 text-right text-ink/70">{num(r.asian_pct).toFixed(1)}%</td>
                                    <td className="py-2.5 text-right text-ink/70">{int(r.total_listings)}</td>
                                    <td className="py-2.5 text-right text-ink/70">${int(r.avg_listing_price)}</td>
                                    <td className="py-2.5 text-right text-ink/70">${int(r.min_listing_price)}</td>
                                    <td className="py-2.5 text-right text-ink/70">${int(r.max_listing_price)}</td>
                                    <td className="py-2.5 text-right text-ink/70">{int(r.avg_house_size)}</td>
                                    <td className="py-2.5 text-right text-ink/70">${num(r.avg_price_per_sqft).toFixed(2)}</td>
                                    <td className="py-2.5 text-right">
                                        <SignalBadge level={levelFor(num(r.median_income), maxRate)} size="sm" />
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
