import { useState } from 'react'
import usePendingRequests from '../api/usePendingRequests'
import CityLeaderboardPanel from '../components/trends/CityLeaderboardPanel'
import CountyMarketPanel from '../components/trends/CountyMarketPanel'
import ValueScorePanel from '../components/trends/ValueScorePanel'
import PageFilterBar from '../components/ui/PageFilterBar'
import PageHeader from '../components/ui/PageHeader'

const DEFAULTS = {
  state: 'Pennsylvania',
  city: '',
  censusYear: 2017,
  minPrice: 300000,
  maxPrice: 1000000,
  targetIncome: 300000,
}

const CRIME_MIN_YEAR = 1980
const CRIME_MAX_YEAR = 2014

const FIELDS = [
  { key: 'state', label: 'State', placeholder: 'Pennsylvania', required: true, span: 'flex-[1.3] min-w-[150px]' },
  { key: 'censusYear', label: 'Census year', type: 'number', span: 'flex-1 min-w-[120px]' },
  { key: 'minPrice', label: 'Min price', type: 'number', span: 'flex-1 min-w-[130px]' },
  { key: 'maxPrice', label: 'Max price', type: 'number', span: 'flex-1 min-w-[130px]' },
  { key: 'targetIncome', label: 'Target income', type: 'number', span: 'flex-1 min-w-[130px]' },
]

export default function Trends() {
  const [filters, setFilters] = useState(DEFAULTS)
  // Tracks the actual in-flight requests rather than a fixed timer, so the
  // button stays in its loading state until the panels really have their data.
  const isApplying = usePendingRequests()

  const handleApply = (draft) => setFilters(draft)

  return (
    <div className="max-w-7xl">
      <PageHeader
        eyebrow="/Trends"
        title="Where the money actually goes further."
        description="This is where all three datasets meet. We score cities on what you get per dollar once safety is priced in, rank them on affordability, diversity, and income fit, and lay out how each county's housing market lines up against its demographic profile."
      />

      <div className="mb-6">
        <PageFilterBar
          fields={FIELDS}
          initialValues={DEFAULTS}
          onApply={handleApply}
          isLoading={isApplying}
          submitLabel="Update view"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
        <div className="xl:col-span-5">
          <ValueScorePanel
            state={filters.state}
            city={filters.city}
            minYear={CRIME_MIN_YEAR}
            maxYear={CRIME_MAX_YEAR}
            censusYear={filters.censusYear}
            minPrice={filters.minPrice}
            maxPrice={filters.maxPrice}
          />
        </div>
        <div className="xl:col-span-7">
          <CityLeaderboardPanel
            state={filters.state}
            censusYear={filters.censusYear}
            targetIncome={filters.targetIncome}
          />
        </div>
      </div>

      <CountyMarketPanel state={filters.state} censusYear={filters.censusYear} />
    </div>
  )
}
