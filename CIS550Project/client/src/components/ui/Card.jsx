export default function Card({ title, subtitle, eyebrow, action, children, className = '' }) {
  return (
    <section className={`bg-white border border-border rounded-xl2 shadow-card ${className}`}>
      {(title || eyebrow) && (
        <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-border">
          <div>
            {eyebrow && (
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-primary-500 mb-1">
                {eyebrow}
              </p>
            )}
            {title && <h3 className="font-display text-lg text-ink">{title}</h3>}
            {subtitle && <p className="text-sm text-ink/55 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className="p-6">{children}</div>
    </section>
  )
}
