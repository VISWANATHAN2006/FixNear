import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, X, Play, CheckCircle2, Banknote, Eye, CalendarCheck } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { formatCurrency, formatDate, formatTime } from '../../utils/constants'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import { EmptyState, LoadingSpinner } from '../../components/CommonUI'

const TABS = ['All', 'Pending', 'Accepted', 'In Progress', 'Completed', 'Rejected', 'Cancelled']

export default function ProviderBookings() {
  const { showToast } = useToast()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('All')
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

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

  const runAction = async (id, action, successMsg) => {
    try {
      await api.post(`/api/bookings/${id}/${action}`)
      showToast(successMsg, 'success')
      fetchBookings()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const handleReject = async (e) => {
    e.preventDefault()
    try {
      await api.post(`/api/bookings/${rejectTarget.id}/reject`, { reason: rejectReason })
      showToast('Booking rejected.', 'info')
      setRejectTarget(null)
      setRejectReason('')
      fetchBookings()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const handleMarkCashPaid = async (bookingId) => {
    try {
      await api.post(`/api/payments/${bookingId}/confirm`, { payment_method: 'cash' })
      showToast('Cash payment marked as received!', 'success')
      fetchBookings()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Booking Requests &amp; Jobs</h1>
        <p className="text-sm text-slate-500">
          Review incoming requests, start jobs, and mark services completed.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setStatusFilter(t)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border ${
              statusFilter === t
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No bookings under this filter"
          description="Incoming customer booking requests will appear here."
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">
                      {b.booking_code}
                    </span>
                    <StatusBadge status={b.status} />
                    {b.payment_status && <StatusBadge status={b.payment_status} />}
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">{b.service_title}</h3>
                  <p className="text-sm text-slate-700">
                    Customer: <span className="font-semibold">{b.customer_name}</span>
                    {b.customer_phone && ` • ${b.customer_phone}`}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDate(b.scheduled_date)} at {formatTime(b.scheduled_time)} •{' '}
                    {b.service_address}
                  </p>
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5 border border-slate-100 mt-2">
                    Issue: {b.problem_description}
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

                    {b.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => runAction(b.id, 'accept', 'Booking accepted!')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectTarget(b)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}

                    {b.status === 'Accepted' && (
                      <button
                        type="button"
                        onClick={() => runAction(b.id, 'start', 'Service marked In Progress!')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                      >
                        <Play className="w-3.5 h-3.5" /> Start Job
                      </button>
                    )}

                    {b.status === 'In Progress' && (
                      <button
                        type="button"
                        onClick={() => runAction(b.id, 'complete', 'Service marked Completed!')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed
                      </button>
                    )}

                    {b.status === 'Completed' &&
                      b.payment_method === 'cash' &&
                      b.payment_status !== 'paid' && (
                        <button
                          type="button"
                          onClick={() => handleMarkCashPaid(b.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                        >
                          <Banknote className="w-3.5 h-3.5" /> Confirm Cash Paid
                        </button>
                      )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleReject}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Reject Booking {rejectTarget.booking_code}
            </h3>
            <textarea
              required
              minLength={3}
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why you cannot take this job..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Back
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
