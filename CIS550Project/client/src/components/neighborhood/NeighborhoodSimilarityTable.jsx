import { useEffect, useMemo, useState } from 'react'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import SignalBadge from '../ui/SignalBadge'
import { getNeighborhoodSimilarity } from '../../api/queries'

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
    { key: 'city', label: 'City', align: 'left' },
    { key: 'neighborhood_county', label: 'County', align: 'left' },
    { key: 'poverty', label: 'Poverty', align: 'right' },
    { key: 'income', label: 'Median Income', align: 'right' },
    { key: 'unemployment', label: 'Unemployment', align: 'right' },
    { key: 'statistical_difference_score', label: 'Similarity Score', align: 'right' },

]

export default function NeighborhoodSimilarityTable({ state, city, censusYear }) {
    const [status, setStatus] = useState('loading')
    const [rows, setRows] = useState([])
    const [error, setError] = useState(null)
    const [sort, setSort] = useState({ key: 'statistical_difference_score', dir: 'asc' })

    useEffect(() => {
        let cancelled = false
        setStatus('loading')
        getNeighborhoodSimilarity({ state, city, censusYear }).then(({ data, error }) => {
            if (cancelled) return
            setRows(data)
            setError(error)
            setStatus('done')
        })
        return () => { cancelled = true }
    }, [state, city, censusYear])

    const maxRate = useMemo(
        () => rows.reduce((m, r) => Math.max(m, num(r.statistical_difference_score)), 0),
        [rows],
    )

    const sorted = useMemo(() => {
        const out = [...rows]
        out.sort((a, b) => {
            const av = a[sort.key], bv = b[sort.key]
            const cmp = typeof av === 'string'
                ? String(av).localeCompare(String(bv))
                : num(av) - num(bv)
            return sort.dir === 'asc' ? cmp : -cmp
        })
        return out
    }, [rows, sort])

    const toggleSort = (key) =>
        setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))

    return (
        <Card
            eyebrow="neighborhood_similarity"
            title={`Neighborhoods most like ${city}`}
            subtitle="Ranked by similarity across poverty, income, and unemployment."
        >
            {status === 'done' && error && <ErrorState message={error} />}
            {status === 'loading' && <LoadingState rows={6} />}
            {status === 'done' && !error && sorted.length === 0 && (
                <EmptyState message="No neighborhood data for this area yet." hint="Check that the census year has matching population data." />
            )}
            {status === 'done' && sorted.length > 0 && (
                <div className="overflow-x-auto -mx-6 px-6 scrollbar-thin">
                    <table className="w-full text-sm min-w-[680px]">
                        <thead>
                            <tr className="text-[11px] uppercase tracking-wide text-ink/40 border-b border-border">
                                {COLUMNS.map((c) => (
                                    <th
                                        key={c.key}
                                        onClick={() => toggleSort(c.key)}
                                        className={`pb-2 font-semibold cursor-pointer select-none hover:text-primary-600 transition-colors ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                                    >
                                        {c.label}
                                        {sort.key === c.key && (
                                            <span className="ml-1 text-primary-500">{sort.dir === 'asc' ? '▲' : '▼'}</span>
                                        )}
                                    </th>
                                ))}
                                <th className="pb-2 font-semibold text-right">Signal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {sorted.map((r, i) => (
                                <tr key={`${r.city}-${r.neighborhood_county}-${i}`} className="hover:bg-primary-50/40 transition-colors">
                                    <td className="py-2.5 font-medium text-ink">{r.city}</td>
                                    <td className="py-2.5 text-ink/60">{r.neighborhood_county}</td>
                                    <td className="py-2.5 text-right text-ink/70">{num(r.poverty).toFixed(2)}</td>
                                    <td className="py-2.5 text-right text-ink/70">{num(r.income).toFixed(2)}</td>
                                    <td className="py-2.5 text-right font-semibold text-ink">{num(r.unemployment).toFixed(2)}</td>
                                    <td className="py-2.5 text-right font-semibold text-ink">{num(r.statistical_difference_score).toFixed(2)}</td>

                                    <td className="py-2.5 text-right">
                                        <SignalBadge level={levelFor(1 - num(r.statistical_difference_score), maxRate)} size="sm" />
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
