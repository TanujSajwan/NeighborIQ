export default function ComingSoon({ eyebrow, title, description, plannedQueries = [] }) {
  return (
    <div className="max-w-2xl">
      <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-primary-500 mb-2">
        {eyebrow} · Coming soon
      </p>
      <h1 className="font-display text-3xl text-ink mb-3">{title}</h1>
      <p className="text-ink/60 leading-relaxed mb-6">{description}</p>

      {plannedQueries.length > 0 && (
        <div className="rounded-xl2 border border-dashed border-border bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink/40 mb-3">
            Wired to these queries once built
          </p>
          <ul className="space-y-2">
            {plannedQueries.map((q) => (
              <li key={q} className="flex items-center gap-2 text-sm text-ink/70">
                <span className="h-1.5 w-1.5 rounded-full bg-primary-300" />
                {q}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
