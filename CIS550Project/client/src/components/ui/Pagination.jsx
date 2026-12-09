const BUTTON =
  'rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-ink/70 hover:bg-surface hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-ink/70'

/**
 * Footer control for the sortable tables. Buttons are disabled rather than
 * hidden at the boundaries so the row doesn't shift as you page through.
 *
 * `summary` is the caller's "Showing X–Y of Z" line — each table counts a
 * different thing (cities, listings) and names its own sort column.
 */
export default function Pagination({ page, pageCount, onChange, summary }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-1 border-t border-border">
      <p className="text-xs text-ink/45">{summary}</p>
      <div className="flex items-center gap-2 shrink-0">
        <button type="button" onClick={() => onChange(page - 1)} disabled={page === 0} className={BUTTON}>
          ← Prev
        </button>
        <span className="text-xs text-ink/50 tabular-nums px-1">
          Page {page + 1} of {pageCount.toLocaleString()}
        </span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= pageCount - 1}
          className={BUTTON}
        >
          Next →
        </button>
      </div>
    </div>
  )
}
