import { useEffect, useState } from 'react'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import SignalBadge from '../ui/SignalBadge'
import { getSafeHavenSearch } from '../../api/queries'

const currency = (n) => `$${Number(n).toLocaleString()}`

function signalFor(index, total) {
    if (total <= 1) return 'safe'
    const pct = index / (total - 1)
    if (pct <= 0.33) return 'safe'
    if (pct <= 0.66) return 'watch'
    return 'high'
}

export default function SafeHavenListCardDetails({
    state, city, minYear, maxYear, minPrice, maxPrice, minBed, maxBed, minBath, maxBath, minSqft, maxSqft,
    selectedKey, onSelectRow,
}) {
    const [status, setStatus] = useState('loading')
    const [rows, setRows] = useState([])
    const [error, setError] = useState(null)

    useEffect(() => {
        let cancelled = false
        setStatus('loading')
        getSafeHavenSearch({
            state, city, minYear, maxYear,
            minPrice, maxPrice, minBed, maxBed, minBath, maxBath, minSqft, maxSqft,
        }).then(({ data, error }) => {
            if (cancelled) return
            const sorted = [...data].sort((a, b) => (a.safe_haven_rank ?? 0) - (b.safe_haven_rank ?? 0)).slice(0, 6)
            setRows(sorted)
            setError(error)
            setStatus('done')
        })
        return () => { cancelled = true }
    }, [state, city, minYear, maxYear, minPrice, maxPrice, minBed, maxBed, minBath, maxBath, minSqft, maxSqft])

    return (
        <Card
            eyebrow="safe_haven_search"
            title="Safe Haven Search"
            subtitle="Ranked by lowest crime rate per capita, then price"
        >
            {status === 'done' && error && <ErrorState message={error} />}
            {status === 'loading' && <LoadingState rows={5} />}
            {status === 'done' && !error && rows.length === 0 && (
                <EmptyState message="No listings matched." hint="Broaden the budget or size filters once this route is live." />
            )}
            {status === 'done' && rows.length > 0 && (
                <ul role="listbox" aria-label="Ranked listings" className="divide-y divide-border -mx-6">
                    {rows.map((r, i) => {
                        // real_estate_id is unique per listing and is what the
                        // details panel needs to look the row up.
                        const key = `${r.real_estate_id ?? r.city}-${i}`
                        const isSelected = key === selectedKey
                        return (
                            <li
                                key={key}
                                // Selecting a listing was mouse-only. Exposing the row as a
                                // keyboard-focusable option lets it be reached with Tab and
                                // chosen with Enter or Space, and reports selection state.
                                role="option"
                                aria-selected={isSelected}
                                tabIndex={0}
                                onClick={() => onSelectRow?.(key, r)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault()
                                        onSelectRow?.(key, r)
                                    }
                                }}
                                className={`px-6 py-3.5 flex items-center justify-between gap-4 cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 ${isSelected ? 'bg-primary-50' : 'hover:bg-surface'
                                    }`}
                            >
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-ink truncate">
                                        {r.city}{r.zips ? `, ${r.zips}` : ''} <span className="text-ink/40 font-normal">· {r.neighborhood_county} County</span>
                                    </p>
                                    <p className="text-xs text-ink/50 mt-0.5">
                                        {r.bed} bd · {r.bath} ba · {Number(r.sqft).toLocaleString()} sqft
                                    </p>
                                </div>
                                <div className="text-right shrink-0">
                                    <p className="text-sm font-semibold text-ink">{currency(r.property_price)}</p>
                                    <div className="mt-1">
                                        <SignalBadge level={signalFor(i, rows.length)} size="sm" />
                                    </div>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}
        </Card>
    )
}
