export default function LoadingState({ rows = 3 }) {
  return (
    <div className="animate-pulse space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-4 rounded bg-ink/[0.06]" style={{ width: `${88 - i * 12}%` }} />
      ))}
    </div>
  )
}
