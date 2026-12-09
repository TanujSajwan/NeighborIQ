import { useEffect, useState } from 'react'
import { getCityCounty } from '../api/queries'
import usePendingRequests from '../api/usePendingRequests'
import CountyMarketProfile from '../components/neighborhood/CountyMarketProfile'
import NeighborhoodSimilarityTable from '../components/neighborhood/NeighborhoodSimilarityTable'
import PropertySearch from '../components/neighborhood/PropertySearch'
import PageFilterBar from '../components/ui/PageFilterBar'
import PageHeader from '../components/ui/PageHeader'


const CENSUS_YEAR = 2017

const DEFAULTS = {
  state: 'Pennsylvania',
  city: 'Philadelphia',
  censusYear: 2017
}

const FIELDS = [
  { key: 'state', label: 'State', placeholder: 'Pennsylvania', required: true, span: 'flex-[1.4] min-w-[160px]' },
  { key: 'city', label: 'City', required: true, placeholder: 'All cities', span: 'flex-[1.4] min-w-[160px]' },
  { key: 'censusYear', label: 'Census year', required: true, type: 'number', span: 'flex-1 min-w-[110px]' },
]

const DEFAULTS_PROPERTYSEARCH = {
  state: 'Pennsylvania',
  city: 'Philadelphia',
  censusYear: 2017,
  minPrice: 300000,
  maxPrice: 50000000,
  minBed: 1,
  minBath: 1
}

const FIELDS_PROPERTYSEARCH = [
  { key: 'state', label: 'State', placeholder: 'Pennsylvania', required: true, span: 'flex-[1.4] min-w-[160px]' },
  { key: 'city', label: 'City', required: true, placeholder: 'Philadelphia', span: 'flex-[1.4] min-w-[160px]' },
  { key: 'minPrice', label: 'Min. Price', required: true, type: 'number', span: 'flex-1 min-w-[110px]', placeholder: 300000, },
  { key: 'maxPrice', label: 'Max. Price', required: true, type: 'number', span: 'flex-1 min-w-[110px]', placeholder: 50000000, },
  { key: 'minBed', label: 'Min. Bed', required: true, type: 'number', span: 'flex-1 min-w-[110px]', placeholder: 1, },
  { key: 'minBath', label: 'Min, Bath', required: true, type: 'number', span: 'flex-1 min-w-[110px]', placeholder: 1, }
]

export default function Neighborhood() {
  const [filters, setFilters] = useState(DEFAULTS)
  const [county, setCounty] = useState('')

  // Property Search States
  const [propertyFilters, setPropertyFilters] = useState(DEFAULTS_PROPERTYSEARCH)

  // One page-wide signal covers both filter bars. It's coarser than a flag per
  // bar, but it reports the truth — the old per-bar timers cleared after 400ms
  // whether or not anything had loaded.
  const isPending = usePendingRequests()

  const handleApply = (draft) => setFilters(draft)

  const handleApplyProperty = (draft) => setPropertyFilters(draft)

  useEffect(() => {
    let cancelled = false
    getCityCounty({ state: filters.state, city: filters.city })
      .then(({ data }) => {
        if (cancelled) return
        setCounty(data[0]?.county_name ?? '')
      })
    return () => { cancelled = true }
  },
    [filters.state, filters.city]
  )

  return (
    <>
      <div className="max-w-7xl">
        <PageHeader
          eyebrow="/Neighborhood"
          title="Neighborhood drill-down"
          description="Pick a city and see its full profile: real estate market, crime statistics, and demographic makeup side by side, plus similar neighborhoods elsewhere in the state to compare against."
        />
      </div>

      <div className="mb-6">
        <PageFilterBar
          fields={FIELDS}
          initialValues={DEFAULTS}
          onApply={handleApply}
          isLoading={isPending}
          submitLabel="Update view"
        />
      </div>

      <div className="mb-6">
        <NeighborhoodSimilarityTable
          state={filters.state}
          city={filters.city}
          censusYear={filters.censusYear}
        />
      </div>

      <div className="mb-6">
        <CountyMarketProfile
          state={filters.state}
          county={county}
          censusYear={filters.censusYear}
        />
      </div>

      <div className="mb-6">
        <PageFilterBar
          fields={FIELDS_PROPERTYSEARCH}
          initialValues={DEFAULTS_PROPERTYSEARCH}
          onApply={handleApplyProperty}
          isLoading={isPending}
          submitLabel="Update view"
        />
      </div>

      <div className="mb-6">
        <PropertySearch
          state={propertyFilters.state}
          city={propertyFilters.city}
          minPrice={propertyFilters.minPrice}
          maxPrice={propertyFilters.maxPrice}
          minBed={propertyFilters.minBed}
          minBath={propertyFilters.minBath}
        />
      </div>
    </>
  )
}


