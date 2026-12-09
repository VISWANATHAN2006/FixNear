import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, MapPin, CreditCard, Clock } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { formatCurrency, formatDate, formatTime } from '../../utils/constants'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import { LoadingSpinner } from '../../components/CommonUI'

export default function BookingDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get(`/api/bookings/${id}`)
      .then(({ data }) => setBooking(data))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }, [id, showToast])

  if (loading) return <LoadingSpinner label="Loading booking details..." />
  if (!booking) return null

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <span className="font-mono text-xs font-bold text-slate-500">
              {booking.booking_code}
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
              {booking.service_title}
            </h1>
            <p className="text-sm text-slate-500">{booking.category_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={booking.status} />
            {booking.payment_status && <StatusBadge status={booking.payment_status} />}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-3">
            <h2 className="font-bold text-slate-900">Appointment Details</h2>
            <p className="flex items-center gap-2 text-slate-600">
              <Calendar className="w-4 h-4 text-blue-600" />
              {formatDate(booking.scheduled_date)} at {formatTime(booking.scheduled_time)}
            </p>
            <p className="flex items-start gap-2 text-slate-600">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                {booking.service_address}
                {booking.service_city ? `, ${booking.service_city}` : ''}
              </span>
            </p>
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase">Problem Description</span>
              <p className="mt-1 text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                {booking.problem_description}
              </p>
            </div>
            {booking.rejection_reason && (
              <p className="text-xs text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-200">
                Rejection reason: {booking.rejection_reason}
              </p>
            )}
            {booking.cancellation_reason && (
              <p className="text-xs text-slate-700 bg-slate-100 p-3 rounded-xl border border-slate-200">
                Cancellation ({booking.cancelled_by_role}): {booking.cancellation_reason}
              </p>
            )}
          </div>

          <div className="space-y-4">
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
              <h2 className="font-bold text-slate-900">Parties &amp; Billing</h2>
              <p className="text-xs text-slate-600">
                Customer: <span className="font-semibold text-slate-900">{booking.customer_name}</span>
                {booking.customer_phone && ` (${booking.customer_phone})`}
              </p>
              <p className="text-xs text-slate-600">
                Provider:{' '}
                <span className="font-semibold text-slate-900">
                  {booking.provider_business_name}
                </span>
                {booking.provider_phone && ` (${booking.provider_phone})`}
              </p>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5" /> {booking.payment_method}
                </span>
                <span className="text-lg font-extrabold text-slate-900">
                  {formatCurrency(booking.quoted_amount)}
                </span>
              </div>
              {booking.transaction_ref && (
                <p className="text-[11px] font-mono text-slate-400">
                  Ref: {booking.transaction_ref}
                </p>
              )}
            </div>

            <div>
              <h2 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-blue-600" /> Status Timeline
              </h2>
              <div className="space-y-2 border-l-2 border-blue-200 pl-3.5">
                {booking.status_history?.map((h, i) => (
                  <div key={i} className="text-xs">
                    <p className="font-bold text-slate-800">{h.status}</p>
                    {h.note && <p className="text-slate-600">{h.note}</p>}
                    <p className="text-[11px] text-slate-400">
                      by {h.changed_by} • {formatDate(h.timestamp)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
