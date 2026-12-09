import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, CreditCard, Star, XCircle, Eye } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { formatCurrency, formatDate, formatTime } from '../../utils/constants'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import { EmptyState, LoadingSpinner } from '../../components/CommonUI'

const STATUS_TABS = ['All', 'Pending', 'Accepted', 'In Progress', 'Completed', 'Cancelled', 'Rejected']

export default function CustomerBookings() {
  const { showToast } = useToast()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('All')

  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelReason, setCancelReason] = useState('')

  const [payTarget, setPayTarget] = useState(null)
  const [payMethod, setPayMethod] = useState('demo_online')
  const [payLoading, setPayLoading] = useState(false)

  const [reviewTarget, setReviewTarget] = useState(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page_size: '50' })
      if (statusFilter !== 'All') params.set('status', statusFilter)
      const { data } = await api.get(`/api/bookings?${params.toString()}`)
      setBookings(data.items || [])
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, showToast])

  useEffect(() => {
    fetchBookings()
  }, [fetchBookings])

  const handleCancelSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post(`/api/bookings/${cancelTarget.id}/cancel`, { reason: cancelReason })
      showToast('Booking cancelled.', 'info')
      setCancelTarget(null)
      setCancelReason('')
      fetchBookings()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const handleDemoPay = async (simulateFail = false) => {
    setPayLoading(true)
    try {
      await api.post(`/api/payments/${payTarget.id}/create-order`)
      await api.post(`/api/payments/${payTarget.id}/confirm`, {
        payment_method: payMethod,
        simulate_failure: simulateFail,
      })
      showToast(
        simulateFail ? 'Simulated payment failure recorded.' : 'Payment confirmed!',
        simulateFail ? 'error' : 'success'
      )
      setPayTarget(null)
      fetchBookings()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setPayLoading(false)
    }
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/api/reviews', {
        booking_id: reviewTarget.id,
        rating: Number(rating),
        comment,
      })
      showToast('Thank you! Review submitted.', 'success')
      setReviewTarget(null)
      setComment('')
      fetchBookings()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">My Bookings</h1>
        <p className="text-sm text-slate-500">Manage upcoming appointments, payments, and reviews.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              statusFilter === tab
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No bookings found"
          description="You don't have any bookings under this status filter."
          action={
            <Link to="/providers" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
              Book a Service
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500">
                    {b.booking_code}
                  </span>
                  <StatusBadge status={b.status} />
                  {b.payment_status && (
                    <StatusBadge status={b.payment_status} />
                  )}
                </div>
                <h3 className="font-bold text-slate-900 text-base">{b.service_title}</h3>
                <p className="text-sm text-slate-600">
                  Provider: <span className="font-semibold">{b.provider_business_name}</span>
                </p>
                <p className="text-xs text-slate-500">
                  Scheduled: {formatDate(b.scheduled_date)} at {formatTime(b.scheduled_time)} •{' '}
                  {b.service_address}
                </p>
              </div>

              <div className="flex flex-col sm:items-end gap-3 shrink-0">
                <span className="text-lg font-extrabold text-slate-900">
                  {formatCurrency(b.quoted_amount)}
                </span>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/bookings/${b.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="w-3.5 h-3.5" /> Details
                  </Link>

                  {['Pending', 'Accepted'].includes(b.status) && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(b)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}

                  {['Accepted', 'In Progress', 'Completed'].includes(b.status) &&
                    b.payment_status !== 'paid' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayTarget(b)
                          setPayMethod(b.payment_method || 'demo_online')
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Pay Now
                      </button>
                    )}

                  {b.status === 'Completed' && !b.has_review && (
                    <button
                      type="button"
                      onClick={() => {
                        setReviewTarget(b)
                        setRating(5)
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600"
                    >
                      <Star className="w-3.5 h-3.5" /> Write Review
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCancelSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Cancel Booking {cancelTarget.booking_code}
            </h3>
            <textarea
              required
              minLength={3}
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium"
              >
                Keep Booking
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                Confirm Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Demo Payment Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold border border-amber-200">
                DEMO PAYMENT WORKFLOW
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-2">
                Complete Payment for {payTarget.booking_code}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Simulated checkout for project demonstration. No real funds are charged.
              </p>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 flex items-center justify-between border border-slate-200">
              <span className="text-sm text-slate-600">Amount Payable</span>
              <span className="text-xl font-extrabold text-slate-900">
                {formatCurrency(payTarget.quoted_amount)}
              </span>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Payment Method</label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="demo_online">Demo Online Payment (Simulated UPI / Card)</option>
                <option value="cash">Cash Payment</option>
              </select>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                disabled={payLoading}
                onClick={() => handleDemoPay(false)}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
              >
                {payLoading ? 'Processing...' : 'Simulate Success Pay'}
              </button>
              <button
                type="button"
                disabled={payLoading}
                onClick={() => handleDemoPay(true)}
                className="py-2.5 px-3 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
              >
                Simulate Failure
              </button>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="py-2.5 px-3 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleReviewSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Rate {reviewTarget.provider_business_name}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`p-2 rounded-xl border ${
                      rating >= star
                        ? 'bg-amber-50 border-amber-300 text-amber-500'
                        : 'border-slate-200 text-slate-300'
                    }`}
                  >
                    <Star className={`w-5 h-5 ${rating >= star ? 'fill-amber-400' : ''}`} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Written Review
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your feedback about service quality and punctuality..."
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
