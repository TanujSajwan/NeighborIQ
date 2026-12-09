import { useSyncExternalStore } from 'react'
import { getPendingCount, subscribePending } from './requestCache'

/**
 * True while any API request is still in flight.
 *
 * The filter bars use this to drive their submit button instead of the old
 * fixed 400ms timer, which reported "done" while the queries behind the page
 * were still running.
 */
export default function usePendingRequests() {
  const count = useSyncExternalStore(subscribePending, getPendingCount, () => 0)
  return count > 0
}
