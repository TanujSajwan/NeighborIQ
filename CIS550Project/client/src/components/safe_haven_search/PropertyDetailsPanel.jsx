import { useEffect, useState } from 'react'
import Card from '../ui/Card'
import LoadingState from '../ui/LoadingState'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import { getPropertyDetails } from '../../api/queries'

const currency = (n) => `$${Number(n).toLocaleString()}`

const formatDate = (iso) => {
    if (!iso) return '—'
    return new Date(iso).toLocaleDateString()
}

export default function PropertyDetailsPanel({ selection }) {
    const [status, setStatus] = useState('idle')
    const [detail, setDetail] = useState(null)
    const [error, setError] = useState(null)

    useEffect(() => {
        if (!selection) {
            setStatus('idle')
            setDetail(null)
            setError(null)
            return
        }
        // Without an id there is no listing to look up. Asking anyway used to
        // return the route's default listing, which showed a stranger's
        // property next to the row the user actually clicked.
        if (selection.real_estate_id == null) {
            setStatus('done')
            setDetail(null)
            setError(null)
            return
        }
        let cancelled = false
        setStatus('loading')
        getPropertyDetails({ real_estate_id: selection.real_estate_id }).then(({ data, error }) => {
            if (cancelled) return
            setDetail(data ?? null)
            setError(error)
            setStatus('done')
        })
        return () => { cancelled = true }
    }, [selection])

    return (
        <Card
            eyebrow="property_details"
            title="Listing details"
            subtitle={selection
                ? [selection.city, selection.zips].filter(Boolean).join(', ')
                : 'Select a listing to see full details'}
        >
            {status === 'done' && error && <ErrorState message={error} />}
            {status === 'idle' && (
                <EmptyState message="Nothing selected yet." hint="Click a row on the left to see its full details here." />
            )}
            {status === 'loading' && <LoadingState rows={5} />}
            {status === 'done' && !error && !detail && (
                <EmptyState message="No details found for this listing." />
            )}
            {status === 'done' && detail && (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                    <div>
                        <dt className="text-xs text-ink/45 uppercase tracking-wide">Price</dt>
                        <dd className="text-sm font-semibold text-ink">{currency(detail.price)}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-ink/45 uppercase tracking-wide">Status</dt>
                        <dd className="text-sm font-semibold text-ink capitalize">{detail.status?.replace('_', ' ')}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-ink/45 uppercase tracking-wide">Bed / Bath</dt>
                        <dd className="text-sm font-semibold text-ink">{detail.bed} bd · {detail.bath} ba</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-ink/45 uppercase tracking-wide">Sqft</dt>
                        <dd className="text-sm font-semibold text-ink">{detail.sqft ? Number(detail.sqft).toLocaleString() : '—'}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-ink/45 uppercase tracking-wide">Lot size (acres)</dt>
                        <dd className="text-sm font-semibold text-ink">{detail.acre_lot ?? '—'}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-ink/45 uppercase tracking-wide">Prev. sold</dt>
                        <dd className="text-sm font-semibold text-ink">{formatDate(detail.prev_sold_date)}</dd>
                    </div>
                    <div className="col-span-2">
                        <dt className="text-xs text-ink/45 uppercase tracking-wide">Location</dt>
                        <dd className="text-sm font-semibold text-ink">
                            {detail.city}, {detail.state} {detail.zip_code} · {detail.county} County
                        </dd>
                    </div>
                </dl>
            )}
        </Card>
    )
}
