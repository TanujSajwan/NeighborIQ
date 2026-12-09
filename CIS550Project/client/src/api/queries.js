import apiClient from './client'
import { cacheKey, dedupedRequest } from './requestCache'

// Every function below returns { data, error }. This app shows live data only:
// when a route fails there is no bundled-sample fallback to swap in, because a
// silent fallback made a dead API look like corrupted results — sample rows for
// Pennsylvania cities carrying Florida zips and counties. `error` is a message
// string on failure and null otherwise, and the card renders ErrorState.
//
// Callers pass camelCase (minYear, censusYear, ...). The Express routes in
// server/routes.js read snake_case off req.query, so the translation happens
// here and nowhere else — a mismatch here silently drops the filter and the
// route falls back to its own defaults.
//
// Requests go through dedupedRequest so that panels sharing a query issue one
// HTTP call between them, and revisiting a page is instant. See requestCache.

function describe(err) {
  if (err?.response) return `${err.response.status} from the API`
  if (err?.code === 'ECONNABORTED') return 'Request timed out'
  return err?.message || 'Request failed'
}

function callApi(path, params) {
  return dedupedRequest(cacheKey(path, params), async () => {
    try {
      const { data } = await apiClient.get(path, { params })
      return { data: Array.isArray(data) ? data : [], error: null }
    } catch (err) {
      console.warn(`[NeighborIQ] ${path} failed:`, err?.message || err)
      return { data: [], error: `GET ${path} — ${describe(err)}` }
    }
  })
}

// Query 1 — GET /safe_haven_search
export function getSafeHavenSearch({
  state, city, minYear, maxYear, censusYear,
  minPrice, maxPrice, minBed, maxBed, minBath, maxBath, minSqft, maxSqft,
}) {
  return callApi(
    '/safe_haven_search',
    {
      state,
      city,
      // The crime window drives the per-capita ranking. Omitting these was why
      // the filter bar's year inputs had no effect on this page.
      min_year: minYear,
      max_year: maxYear,
      census_year: censusYear,
      min_price: minPrice,
      max_price: maxPrice,
      min_bed: minBed,
      max_bed: maxBed,
      min_bath: minBath,
      max_bath: maxBath,
      min_house_size: minSqft,
      max_house_size: maxSqft,
    },
  )
}

// Query 2 — GET /crime_stats
export function getCrimeStats({ state, city, minYear, maxYear, censusYear }) {
  return callApi(
    '/crime_stats',
    { state, city, min_year: minYear, max_year: maxYear, census_year: censusYear },
  )
}

// Query 3 — GET /crime_seasonality
export function getCrimeSeasonality({ state, city, minYear, maxYear }) {
  return callApi(
    '/crime_seasonality',
    { state, city, min_year: minYear, max_year: maxYear },
  )
}

// The Crime page panel takes the full row set and rolls it up itself, so it
// shares this call rather than duplicating the request.
export const getCrimeSeasonalityFull = getCrimeSeasonality

// Query 4 — GET /bang_for_buck
export function getBangForBuck({ state, city, minYear, maxYear, censusYear, minPrice, maxPrice }) {
  return callApi(
    '/bang_for_buck',
    {
      state,
      city,
      min_year: minYear,
      max_year: maxYear,
      census_year: censusYear,
      min_price: minPrice,
      max_price: maxPrice,
    },
  )
}

// Query 5 - GET /neighborhood_recommendations
export function getNeighborhoodSimilarity({ state, city, censusYear }) {
  return callApi(
    '/neighborhood_recommendations',
    { state, city, census_year: censusYear },
  )
}

// Query 6 — GET /city_leaderboard
export function getCityLeaderboard({ state, censusYear, targetIncome }) {
  return callApi(
    '/city_leaderboard',
    { state, census_year: censusYear, target_income: targetIncome },
  )
}

export const getCityLeaderboardFull = getCityLeaderboard

// Query 7 — GET /census_stats (county-level demographic rollup)
export function getCountyDemographics({ state, county, censusYear }) {
  return callApi(
    '/census_stats',
    { state, county, census_year: censusYear },
  )
}

// Query 8 — GET /property_details
// Responds with a single object rather than an array, so it can't share
// callApi's array handling.
export function getPropertyDetails({ real_estate_id }) {
  const params = { real_estate_id }
  return dedupedRequest(cacheKey('/property_details', params), async () => {
    try {
      const { data } = await apiClient.get('/property_details', { params })
      const hasData = data && typeof data === 'object' && Object.keys(data).length > 0
      return { data: hasData ? data : null, error: null }
    } catch (err) {
      console.warn('[NeighborIQ] /property_details failed:', err?.message || err)
      return { data: null, error: `GET /property_details — ${describe(err)}` }
    }
  })
}

// Query 9 — GET /county_market_profile
export function getCountyMarketProfile({ state, censusYear }) {
  return callApi(
    '/county_market_profile',
    { state, census_year: censusYear },
  )
}

// Query 10 — GET /crime_trend
export function getCrimeTrend({ state, city, minYear, maxYear }) {
  return callApi(
    '/crime_trend',
    { state, city },
  )
}

export const getCrimeTrendFull = getCrimeTrend

// Query 11 — GET /property_search
export function getPropertySearch({ state, city, minPrice, maxPrice, minBed, minBath, sortBy, sortDir }) {
  return callApi(
    '/property_search',
    {
      state,
      city,
      min_price: minPrice,
      max_price: maxPrice,
      min_bed: minBed,
      min_bath: minBath,
      sort_by: sortBy,
      sort_dir: sortDir,
    },
  )
}

// Supporting, City County Lookup
export function getCityCounty({ state, city }) {
  return callApi('/city_county_lookup', { state, city })
}
