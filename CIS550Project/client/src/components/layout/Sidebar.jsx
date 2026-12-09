import { NavLink } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', description: 'Live query page', status: 'live' },
  { to: '/safe-haven-search', label: 'Safe Haven Search', description: 'Budget → ranked matches', status: 'live' },
  { to: '/neighborhood', label: 'Neighborhood', description: 'City-level drill-down', status: 'live' },
  { to: '/crime', label: 'Crime', description: 'Trends over time', status: 'live' },
  { to: '/trends', label: 'Trends', description: 'Cross-dataset insight', status: 'live' },
]

function Wordmark() {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <span className="flex items-end gap-0.5" aria-hidden="true">
        <span className="w-1 h-2 rounded-sm bg-signal-safe" />
        <span className="w-1 h-3.5 rounded-sm bg-signal-safe" />
        <span className="w-1 h-5 rounded-sm bg-white" />
      </span>
      <span className="font-display text-xl text-white tracking-tight">NeighborIQ</span>
    </div>
  )
}

export default function Sidebar() {
  return (
    <aside className="w-full md:w-64 shrink-0 bg-primary-800 md:min-h-screen md:sticky md:top-0 flex md:flex-col">
      <div className="w-full px-4 py-6 md:py-8 flex md:flex-col">
        <div className="hidden md:block mb-10">
          <Wordmark />
          <p className="px-2 mt-2 text-xs text-white/45 leading-relaxed">
            Real estate × crime × census, cross-referenced so you don't have to.
          </p>
        </div>

        <nav className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible w-full">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `group flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm shrink-0 md:shrink transition-colors ${isActive ? 'bg-white/10 text-white' : 'text-white/55 hover:bg-white/5 hover:text-white/85'
                }`
              }
            >
              <span>
                <span className="block font-semibold">{item.label}</span>
                <span className="hidden md:block text-[11px] text-white/35 group-hover:text-white/45">
                  {item.description}
                </span>
              </span>
              {item.status === 'soon' && (
                <span className="hidden md:inline-block text-[10px] font-semibold uppercase tracking-wide text-white/35 border border-white/15 rounded-full px-1.5 py-0.5 shrink-0">
                  Soon
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  )
}
