import { useEffect, useMemo, useRef, useState } from 'react'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import SignalBadge from '../ui/SignalBadge'
import Pagination from '../ui/Pagination'
import { getCrimeStats } from '../../api/queries'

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

// The route returns every city in the state — a few thousand rows for a
// statewide query. Sorting and paging both run over the full set, so a column
// re-sort gives you the real top 50 rather than a re-shuffle of one page.
const PAGE_SIZE = 50

const COLUMNS = [
  { key: 'city', label: 'City', align: 'left' },
  { key: 'county', label: 'County', align: 'left' },
  { key: 'city_total_crimes', label: 'Total crimes', align: 'right' },
  { key: 'county_total_population', label: 'County pop.', align: 'right' },
  { key: 'crimes_per_1k_residents', label: 'Per 1k residents', align: 'right' },
]

export default function CrimeRateTable({ state, city, minYear, maxYear, censusYear }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)
  const [sort, setSort] = useState({ key: 'crimes_per_1k_residents', dir: 'asc' })
  const [page, setPage] = useState(0)
  const tableRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    getCrimeStats({ state, city, minYear, maxYear, censusYear }).then(({ data, error }) => {
      if (cancelled) return
      setRows(data)
      setError(error)
      setStatus('done')
    })
    return () => { cancelled = true }
  }, [state, city, minYear, maxYear, censusYear])

  const maxRate = useMemo(
    () => rows.reduce((m, r) => Math.max(m, num(r.crimes_per_1k_residents)), 0),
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

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const start = page * PAGE_SIZE
  const visible = useMemo(() => sorted.slice(start, start + PAGE_SIZE), [sorted, start])

  // A new filter or a new sort order makes the current page number meaningless
  // — page 12 of the old ordering isn't page 12 of the new one.
  useEffect(() => { setPage(0) }, [rows, sort])

  const goToPage = (next) => {
    setPage(next)
    // Paging from the bottom of a 50-row table would otherwise leave you
    // looking at the end of the new page.
    tableRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  const toggleSort = (key) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))

  return (
    <Card
      eyebrow="crime_stats"
      title="Crime rate per 1,000 residents"
      subtitle="City crime totals normalized against county population — click any column to re-sort"
    >
      {status === 'done' && error && <ErrorState message={error} />}
      {status === 'loading' && <LoadingState rows={6} />}
      {status === 'done' && !error && sorted.length === 0 && (
        <EmptyState message="No crime statistics for this area yet." hint="Check that the census year has matching population data." />
      )}
      {status === 'done' && sorted.length > 0 && (
        <div ref={tableRef} className="overflow-x-auto -mx-6 px-6 scrollbar-thin">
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
              {visible.map((r, i) => (
                <tr key={`${r.city}-${r.county}-${i}`} className="hover:bg-primary-50/40 transition-colors">
                  <td className="py-2.5 font-medium text-ink">{r.city}</td>
                  <td className="py-2.5 text-ink/60">{r.county}</td>
                  <td className="py-2.5 text-right text-ink/70">{int(r.city_total_crimes)}</td>
                  <td className="py-2.5 text-right text-ink/70">{int(r.county_total_population)}</td>
                  <td className="py-2.5 text-right font-semibold text-ink">{num(r.crimes_per_1k_residents).toFixed(2)}</td>
                  <td className="py-2.5 text-right">
                    <SignalBadge level={levelFor(num(r.crimes_per_1k_residents), maxRate)} size="sm" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={page}
            pageCount={pageCount}
            onChange={goToPage}
            summary={`Showing ${int(start + 1)}–${int(start + visible.length)} of ${int(sorted.length)} cities, sorted by ${COLUMNS.find((c) => c.key === sort.key)?.label.toLowerCase()} (${sort.dir === 'asc' ? 'lowest' : 'highest'} first).`}
          />
        </div>
      )}
    </Card>
  )
}
