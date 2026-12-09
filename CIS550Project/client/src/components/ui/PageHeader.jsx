export default function PageHeader({ eyebrow, title, description }) {
  return (
    <header className="mb-8">
      <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-primary-500 mb-2">
        {eyebrow}
      </p>
      <h1 className="font-display text-3xl md:text-4xl text-ink mb-3 max-w-xl">{title}</h1>
      {description && <p className="text-ink/55 max-w-2xl leading-relaxed">{description}</p>}
    </header>
  )
}
