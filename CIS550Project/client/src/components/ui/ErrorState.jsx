/**
 * Shown when a route fails. This app renders live data only — there is no
 * sample-data fallback anymore, because a silent fallback made an unreachable
 * API look like wrong numbers rather than a failed request.
 */
export default function ErrorState({ message, hint = 'Check that the API server is running on port 8080, then reload.' }) {
  return (
    <div className="text-center py-8">
      <p className="text-sm font-semibold text-signal-high">Couldn&apos;t load this data</p>
      {message && <p className="text-xs text-ink/55 mt-1.5 font-mono break-words">{message}</p>}
      {hint && <p className="text-xs text-ink/45 mt-1">{hint}</p>}
    </div>
  )
}
