import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import api from '../../services/api'
import { formatDate } from '../../utils/constants'
import RatingStars from '../../components/RatingStars'
import { EmptyState, LoadingSpinner } from '../../components/CommonUI'

export default function ProviderReviews() {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/api/reviews?mine=true&page_size=50')
      .then(({ data }) => setReviews(data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Customer Reviews</h1>
        <p className="text-sm text-slate-500">Feedback submitted by customers after completed jobs.</p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading reviews..." />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews yet"
          description="Completed bookings with customer ratings will show up here."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 text-sm">{r.customer_name}</p>
                  <p className="text-xs text-slate-500">
                    {r.service_title} ({r.booking_code})
                  </p>
                </div>
                <span className="text-xs text-slate-400">{formatDate(r.created_at)}</span>
              </div>
              <RatingStars rating={r.rating} />
              {r.comment && <p className="text-sm text-slate-700 pt-1">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
