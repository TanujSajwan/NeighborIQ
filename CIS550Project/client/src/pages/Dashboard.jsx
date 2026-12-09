import { useState } from 'react'
import usePendingRequests from '../api/usePendingRequests'
import CityLeaderboardCard from '../components/dashboard/CityLeaderboardCard'
import CountyDemographicsCard from '../components/dashboard/CountyDemographicsCard'
import CrimeSeasonalityCard from '../components/dashboard/CrimeSeasonalityCard'
import CrimeTrendCard from '../components/dashboard/CrimeTrendCard'
import SafeHavenListCard from '../components/dashboard/SafeHavenListCard'
import FilterBar from '../components/ui/FilterBar'

const CENSUS_YEAR = 2017

const DEFAULT_FILTERS = {
  state: 'Pennsylvania',
  city: 'Philadelphia',
  minYear: 2010,
  maxYear: 2014,
}

export default function Dashboard() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  // The child cards each fetch independently on filter change; this reflects
  // whether any of those requests is still running, instead of the fixed
  // 400ms timer that used to clear long before the queries came back.
  const isApplying = usePendingRequests()

  const handleApply = (draft) => setFilters(draft)

  return (
    <div className="max-w-7xl">
      <header className="mb-8">
        <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-primary-500 mb-2">
          /Dashboard
        </p>
        <h1 className="font-display text-3xl md:text-4xl text-ink mb-3 max-w-xl">
          Make sure you're safe before committing to the move!
        </h1>
        <p className="text-ink/55 max-w-xl leading-relaxed">
          This is the landing page of our application!
        </p>
      </header>

      <div className="mb-8">
        <FilterBar initialFilters={DEFAULT_FILTERS} onApply={handleApply} isLoading={isApplying} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <SafeHavenListCard state={filters.state} city={filters.city} />
        </div>
        <div className="lg:col-span-7">
          <CrimeSeasonalityCard
            state={filters.state}
            city={filters.city}
            minYear={filters.minYear}
            maxYear={filters.maxYear}
          />
        </div>

        <div className="lg:col-span-7">
          <CityLeaderboardCard state={filters.state} year={CENSUS_YEAR} />
          {/* <CityLeaderboardCard state={filters.state} year={filters.maxYear} /> */}

        </div>
        <div className="lg:col-span-5">
          <CountyDemographicsCard state={filters.state} year={CENSUS_YEAR} />
        </div>

        <div className="lg:col-span-12">
          <CrimeTrendCard state={filters.state} city={filters.city} />
        </div>
      </div>
    </div>
  )
}
