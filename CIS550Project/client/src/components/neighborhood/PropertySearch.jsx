import { useEffect, useMemo, useRef, useState } from 'react'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import Pagination from '../ui/Pagination'
import { getPropertySearch } from '../../api/queries'

const num = (n) => Number(n ?? 0)
const int = (n) => num(n).toLocaleString()
const money = (n) => `$${int(n)}`

const STATUS_LABELS = {
    for_sale: 'For Sale', sold: 'Sold', pending: 'Pending'
}

// Sorting and paging both run over the whole result set, so page 2 is really
// listings 21–40 of the current ordering rather than a re-slice of page 1.
const PAGE_SIZE = 20

const COLUMNS = [
    { key: 'city', label: 'City', align: 'left' },
    { key: 'county', label: 'County', align: 'left' },
    { key: 'status', label: 'Status', align: 'right' },
    { key: 'price', label: 'Price', align: 'right' },
    { key: 'bed', label: 'Bed', align: 'right' },
    { key: 'bath', label: 'Bath', align: 'right' },
    { key: 'sqft', label: 'SQFT', align: 'right' },
    { key: 'acre_lot', label: 'Acre (lot)', align: 'right' },
    { key: 'zip_code', label: 'Zip', align: 'right' },
]

export default function PropertySearch({ state, city, minPrice, maxPrice, minBed, minBath }) {
    const [status, setStatus] = useState('loading')
    const [rows, setRows] = useState([])
    const [error, setError] = useState(null)
    const [sort, setSort] = useState({ key: 'price', dir: 'asc' })
    const [page, setPage] = useState(0)
    const tableRef = useRef(null)

    useEffect(() => {
        let cancelled = false
        setStatus('loading')
        getPropertySearch({ state, city, minPrice, maxPrice, minBed, minBath }).then(({ data, error }) => {
            if (cancelled) return
            setRows(data)
            setError(error)
            setStatus('done')
        })
        return () => { cancelled = true }
    }, [state, city, minPrice, maxPrice, minBed, minBath])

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

    const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
    const start = page * PAGE_SIZE
    const visible = useMemo(() => sorted.slice(start, start + PAGE_SIZE), [sorted, start])

    // A new filter or sort order makes the current page number meaningless —
    // page 4 of the old ordering isn't page 4 of the new one.
    useEffect(() => { setPage(0) }, [rows, sort])

    const goToPage = (next) => {
        setPage(next)
        // Otherwise paging from the bottom leaves you at the end of the new page.
        tableRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    }

    const toggleSort = (key) =>
        setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))

    return (
        <Card
            eyebrow="property_search"
            title={`Real Estate Listings`}
            subtitle="Browse available properties"
        >
            {status === 'done' && error && <ErrorState message={error} />}
            {status === 'loading' && <LoadingState rows={6} />}
            {status === 'done' && !error && sorted.length === 0 && (
                <EmptyState message="No listings data for this area yet." hint="Change your fiters to be more expansive." />
            )}
            {status === 'done' && sorted.length > 0 && (
                <div ref={tableRef} className="overflow-x-auto -mx-6 px-6 scrollbar-thin">
                    <table className="w-full text-sm min-w-[900px]">
                        <thead>
                            <tr className="text-[11px] uppercase tracking-wide text-ink/40 border-b border-border">
                                {COLUMNS.map((c) => (
                                    <th
                                        key={c.key}
                                        // Sorting was click-only and invisible to screen readers.
                                        // A real button plus aria-sort makes the column keyboard
                                        // reachable and announces the current direction.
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
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {visible.map((r) => (
                                <tr key={`${r.real_estate_id}`} className="hover:bg-primary-50/40 transition-colors">
                                    <td className="py-2.5 font-medium text-ink">{r.city}</td>
                                    <td className="py-2.5 text-ink/60">{r.county}</td>
                                    <td className="py-2.5 text-right font-semibold text-ink">{r.status}</td>
                                    <td className="py-2.5 text-right text-ink/70">{money(r.price)}</td>
                                    <td className="py-2.5 text-right text-ink/70">{r.bed}</td>
                                    <td className="py-2.5 text-right text-ink/70">{r.bath}</td>
                                    <td className="py-2.5 text-right text-ink/70">{int(r.sqft)}</td>
                                    <td className="py-2.5 text-right text-ink/70">{r.acre_lot}</td>
                                    <td className="py-2.5 text-right text-ink/70">{r.zip_code}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <Pagination
                        page={page}
                        pageCount={pageCount}
                        onChange={goToPage}
                        summary={`Showing ${int(start + 1)}–${int(start + visible.length)} of ${int(sorted.length)} listings, sorted by ${COLUMNS.find((c) => c.key === sort.key)?.label.toLowerCase()} (${sort.dir === 'asc' ? 'lowest' : 'highest'} first).`}
                    />
                </div>
            )}
        </Card>
    )
}
