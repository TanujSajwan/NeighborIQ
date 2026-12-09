const LEVELS = {
  safe: { bars: 3, color: 'bg-signal-safe', text: 'text-signal-safe', soft: 'bg-signal-safeSoft', label: 'Safe signal' },
  watch: { bars: 2, color: 'bg-signal-watch', text: 'text-signal-watch', soft: 'bg-signal-watchSoft', label: 'Watch signal' },
  high: { bars: 1, color: 'bg-signal-high', text: 'text-signal-high', soft: 'bg-signal-highSoft', label: 'Elevated signal' },
}

const HEIGHTS = ['h-2', 'h-3.5', 'h-5']

/**
 * Renders three ascending bars, like signal strength — except here more
 * bars lit means a safer read on the data, not a stronger connection.
 * `level` is one of 'safe' | 'watch' | 'high'.
 */
export default function SignalBadge({ level = 'watch', label, size = 'md' }) {
  const cfg = LEVELS[level] || LEVELS.watch
  const isSmall = size === 'sm'

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full pl-2 pr-3 ${isSmall ? 'py-1' : 'py-1.5'} ${cfg.soft}`}
      title={cfg.label}
    >
      <span className="flex items-end gap-0.5" aria-hidden="true">
        {HEIGHTS.map((h, i) => (
          <span
            key={i}
            className={`w-1 rounded-sm ${h} ${i < cfg.bars ? cfg.color : 'bg-ink/10'}`}
          />
        ))}
      </span>
      <span className={`text-xs font-semibold ${cfg.text}`}>{label || cfg.label}</span>
    </span>
  )
}
