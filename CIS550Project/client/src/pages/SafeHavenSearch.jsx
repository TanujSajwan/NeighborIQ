import ComingSoon from '../components/ui/ComingSoon'
import SafeHavenListCardDetails from '../components/safe_haven_search/SafeHavenListCardDetails'
import PropertyDetailsPanel from '../components/safe_haven_search/PropertyDetailsPanel'
import PageFilterBar from '../components/ui/PageFilterBar'
import { useState } from 'react'
import PageHeader from '../components/ui/PageHeader'
import usePendingRequests from '../api/usePendingRequests'

// const CENSUS_YEAR = 2017

// Defaults mirror the ones GET /safe_haven_search falls back to, so what the
// bar shows is what the route actually applies.
const DEFAULT_FILTERS = {
  state: 'Pennsylvania',
  city: 'Philadelphia',
  minYear: 2010,
  maxYear: 2014,
  minPrice: 300000,
  maxPrice: 500000,
  minBed: 1,
  minBath: 1,
  minSqft: 2000,
  maxSqft: 10000,
}

const FIELDS = [
  { key: 'state', label: 'State', placeholder: 'Pennsylvania', required: true, span: 'flex-1 min-w-[160px]' },
  { key: 'city', label: 'City', placeholder: 'All cities', span: 'flex-1 min-w-[160px]' },
  { key: 'minYear', label: 'Crime data from', type: 'number', span: 'w-[120px]' },
  { key: 'maxYear', label: 'through', type: 'number', span: 'w-[120px]' },
  { key: 'minPrice', label: 'Min price', type: 'number', span: 'w-[140px]' },
  { key: 'maxPrice', label: 'Max price', type: 'number', span: 'w-[140px]' },
  { key: 'minBed', label: 'Min beds', type: 'number', span: 'w-[110px]' },
  { key: 'minBath', label: 'Min baths', type: 'number', span: 'w-[110px]' },
  { key: 'minSqft', label: 'Min sqft', type: 'number', span: 'w-[120px]' },
  { key: 'maxSqft', label: 'Max sqft', type: 'number', span: 'w-[120px]' },
]

export default function SafeHavenSearch() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [selected, setSelected] = useState(null)
  // Reflects the child cards' real in-flight requests rather than a 400ms timer.
  const isApplying = usePendingRequests()

  const handleApply = (draft) => {
    setFilters(draft)
    setSelected(null)
  }

  return (
    <>
      <div className="max-w-7xl">
        <PageHeader
          eyebrow="/safe-haven-search"
          title="Safe Haven Search"
          description="Focus on finding a home which meets your criteria, we'll find the safest neighborhoods."
        />
      </div>
      <div className="mb-8">
        <PageFilterBar
          fields={FIELDS}
          initialValues={DEFAULT_FILTERS}
          onApply={handleApply}
          isLoading={isApplying}
          submitLabel="Scan area"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SafeHavenListCardDetails
          state={filters.state}
          city={filters.city}
          minYear={filters.minYear}
          maxYear={filters.maxYear}
          minPrice={filters.minPrice}
          maxPrice={filters.maxPrice}
          minBed={filters.minBed}
          minBath={filters.minBath}
          minSqft={filters.minSqft}
          maxSqft={filters.maxSqft}
          selectedKey={selected?.key}
          onSelectRow={(key, row) => setSelected({ key, row })}
        />
        <PropertyDetailsPanel selection={selected?.row ?? null} />
      </div>
    </>
  )
}
