// Request-level cache, in-flight de-duplication, and a global pending counter.
//
// Three separate problems on the client side:
//
//  1. Repeat cost. Every panel refetches on mount, so navigating Trends →
//     Crime → Trends re-ran all three multi-second aggregations from scratch.
//     The underlying tables are a static class dataset, so a response for a
//     given set of params stays valid for the life of the page.
//
//  2. Duplicate concurrent requests. The Dashboard mounts five panels at once
//     and Trends three, and several of them ask for the same thing —
//     SafeHavenListCard and SafeHavenListCardDetails both call
//     /safe_haven_search with identical params, as do the two county-market
//     panels. Without de-duplication each fires its own HTTP request and the
//     server runs the same query twice in parallel.
//
//  3. Honest loading states. The filter bars faked "working" with a fixed
//     400ms timer, so the button went idle long before the queries returned.
//     Panels track their own pending count here so the button can reflect
//     whether anything is actually still in flight.

const TTL_MS = 10 * 60 * 1000
const MAX_ENTRIES = 120

const cache = new Map()    // key -> { expiresAt, value }
const inFlight = new Map() // key -> Promise<value>

export function cacheKey(path, params = {}) {
  const qs = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&')
  return `${path}?${qs}`
}

// ---- pending-request tracking -------------------------------------------

let pending = 0
const listeners = new Set()

function emit() {
  for (const fn of listeners) fn()
}

export function subscribePending(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getPendingCount() {
  return pending
}

// ---- cache --------------------------------------------------------------

function read(key) {
  const hit = cache.get(key)
  if (!hit) return undefined
  if (hit.expiresAt <= Date.now()) {
    cache.delete(key)
    return undefined
  }
  return hit.value
}

function write(key, value) {
  // Oldest-first eviction; Map preserves insertion order.
  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  cache.set(key, { expiresAt: Date.now() + TTL_MS, value })
}

/**
 * Runs `loader` at most once per key, caching the resolved value.
 *
 * `loader` is expected to resolve to { data, error }. Only successful
 * responses are cached — caching a failure would keep the card in an error
 * state for ten minutes after the API recovers, so a failed key is retried on
 * the next mount.
 */
export function dedupedRequest(key, loader) {
  const cached = read(key)
  if (cached !== undefined) return Promise.resolve(cached)

  const existing = inFlight.get(key)
  if (existing) return existing

  pending += 1
  emit()

  const promise = loader()
    .then((result) => {
      if (result && !result.error) write(key, result)
      return result
    })
    .finally(() => {
      inFlight.delete(key)
      pending = Math.max(0, pending - 1)
      emit()
    })

  inFlight.set(key, promise)
  return promise
}

export function clearRequestCache() {
  cache.clear()
}
