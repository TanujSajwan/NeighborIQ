export default function EmptyState({ message = 'No results for this area yet.', hint }) {
  return (
    <div className="text-center py-8">
      <p className="text-sm font-medium text-ink/70">{message}</p>
      {hint && <p className="text-xs text-ink/45 mt-1">{hint}</p>}
    </div>
  )
}
