import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  History,
  Eye,
  Trash2,
  Link2,
  Stethoscope,
  ShieldAlert,
  IndianRupee,
  X,
  CalendarCheck,
} from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { formatCurrency, formatDate } from '../../utils/constants'
import { useToast } from '../../context/ToastContext'
import RecommendedProviderCard from '../../components/RecommendedProviderCard'
import { ConfirmDialog, EmptyState, LoadingSpinner } from '../../components/CommonUI'

export default function DiagnosisHistoryPage() {
  const { showToast } = useToast()

  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  const [detailLoading, setDetailLoading] = useState(false)
  const [selectedDetail, setSelectedDetail] = useState(null)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const [linkTarget, setLinkTarget] = useState(null)
  const [customerBookings, setCustomerBookings] = useState([])
  const [selectedBookingId, setSelectedBookingId] = useState('')
  const [linking, setLinking] = useState(false)

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/api/diagnosis/history?page=${page}&page_size=10`)
      setItems(data.items || [])
      setTotalPages(data.total_pages || 1)
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load diagnosis history'), 'error')
    } finally {
      setLoading(false)
    }
  }, [page, showToast])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const openDetail = async (id) => {
    setDetailLoading(true)
    setSelectedDetail({ loading: true })
    try {
      const { data } = await api.get(`/api/diagnosis/history/${id}`)
      setSelectedDetail(data)
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not load diagnosis details'), 'error')
      setSelectedDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.delete(`/api/diagnosis/history/${deleteTarget.id}`)
      showToast('Diagnosis history entry deleted.', 'info')
      setDeleteTarget(null)
      fetchHistory()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setDeleting(false)
    }
  }

  const openLinkModal = async (item) => {
    setLinkTarget(item)
    setSelectedBookingId('')
    try {
      const { data } = await api.get('/api/bookings?page_size=50')
      const list = data.items || []
      setCustomerBookings(list)
      if (list.length > 0) setSelectedBookingId(String(list[0].id))
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not load your bookings'), 'error')
    }
  }

  const handleLinkBooking = async (e) => {
    e.preventDefault()
    if (!linkTarget || !selectedBookingId) return
    setLinking(true)
    try {
      await api.patch(`/api/diagnosis/history/${linkTarget.id}/link-booking`, {
        booking_id: Number(selectedBookingId),
      })
      showToast('Diagnosis linked to booking!', 'success')
      setLinkTarget(null)
      fetchHistory()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setLinking(false)
    }
  }

  const severityBadge = (sev) => {
    if (sev === 'High') return 'bg-rose-50 text-rose-700 border-rose-200'
    if (sev === 'Medium') return 'bg-amber-50 text-amber-700 border-amber-200'
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Diagnosis History</h1>
          <p className="text-sm text-slate-500">
            Review past repair diagnoses, approximate estimates, and linked bookings.
          </p>
        </div>
        <Link
          to="/diagnosis"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold self-start"
        >
          <Stethoscope className="w-4 h-4" /> New Diagnosis
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your diagnosis history..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={History}
          title="No saved diagnoses yet"
          description="Run Smart Repair Diagnosis to get preliminary issue identification, approximate cost ranges, and recommended technicians."
          action={
            <Link
              to="/diagnosis"
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Run Smart Diagnosis
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
                    {item.primary_category_name || 'General'}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${severityBadge(
                      item.severity
                    )}`}
                  >
                    {item.severity}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {item.confidence_score}% match
                  </span>
                  {item.linked_booking_id && (
                    <Link
                      to={`/bookings/${item.linked_booking_id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:underline"
                    >
                      <CalendarCheck className="w-3 h-3" /> Linked Booking #{item.linked_booking_id}
                    </Link>
                  )}
                </div>

                <h3 className="font-bold text-slate-900 text-base">{item.primary_issue_title}</h3>
                <p className="text-sm text-slate-600 line-clamp-2">{item.problem_description}</p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                  <span>{formatDate(item.created_at)}</span>
                  {item.location_city && <span>Location: {item.location_city}</span>}
                  <span>{item.recommendation_count} provider(s) matched</span>
                </div>
              </div>

              <div className="flex flex-col sm:items-end gap-3 shrink-0">
                <div className="text-left sm:text-right">
                  {item.estimated_min_cost !== null && item.estimated_max_cost !== null ? (
                    <>
                      <span className="text-[11px] uppercase font-bold text-slate-400 block">
                        Approx. Estimate
                      </span>
                      <span className="text-base font-extrabold text-slate-900">
                        {formatCurrency(item.estimated_min_cost)} –{' '}
                        {formatCurrency(item.estimated_max_cost)}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-amber-700 font-semibold">
                      Insufficient details for estimate
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openDetail(item.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Details
                  </button>

                  {!item.linked_booking_id && (
                    <button
                      type="button"
                      onClick={() => openLinkModal(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      <Link2 className="w-3.5 h-3.5" /> Link Booking
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-slate-600 font-medium">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                Diagnosis Report #{selectedDetail.id || ''}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {detailLoading || selectedDetail.loading ? (
                <LoadingSpinner label="Loading diagnosis details..." />
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
                        {selectedDetail.primary_category_name || 'General'}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${severityBadge(
                          selectedDetail.severity
                        )}`}
                      >
                        Severity: {selectedDetail.severity}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        Confidence: {selectedDetail.confidence_score}%
                      </span>
                    </div>
                    <h4 className="text-xl font-extrabold text-slate-900">
                      {selectedDetail.primary_issue_title}
                    </h4>
                    <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-200">
                      {selectedDetail.problem_description}
                    </p>
                  </div>

                  {selectedDetail.diagnosis_result?.safety_warnings?.length > 0 && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 space-y-1.5">
                      <p className="font-bold text-rose-800 text-xs flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4" /> Safety Warnings
                      </p>
                      <ul className="list-disc pl-5 text-xs text-rose-900 space-y-1">
                        {selectedDetail.diagnosis_result.safety_warnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedDetail.diagnosis_result?.primary_issue?.possible_causes?.length > 0 && (
                    <div>
                      <p className="text-xs font-bold uppercase text-slate-500 mb-1.5">
                        Possible Causes
                      </p>
                      <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                        {selectedDetail.diagnosis_result.primary_issue.possible_causes.map(
                          (c, i) => (
                            <li key={i}>{c}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}

                  <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-blue-900 flex items-center gap-1">
                        <IndianRupee className="w-3.5 h-3.5" /> Approximate Cost Estimate
                      </span>
                      <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                        APPROXIMATE — NOT GUARANTEED
                      </span>
                    </div>
                    <p className="text-base font-extrabold text-slate-900">
                      {selectedDetail.estimated_min_cost !== null &&
                      selectedDetail.estimated_max_cost !== null
                        ? `${formatCurrency(selectedDetail.estimated_min_cost)} – ${formatCurrency(
                            selectedDetail.estimated_max_cost
                          )}`
                        : selectedDetail.diagnosis_result?.cost_estimate?.price_range_text ||
                          'Insufficient details'}
                    </p>
                    {selectedDetail.diagnosis_result?.cost_estimate?.cost_disclaimer && (
                      <p className="text-xs text-slate-600">
                        {selectedDetail.diagnosis_result.cost_estimate.cost_disclaimer}
                      </p>
                    )}
                  </div>

                  {selectedDetail.recommendations?.length > 0 && (
                    <div className="space-y-3">
                      <h5 className="font-bold text-slate-900 text-sm">
                        Recommended Providers ({selectedDetail.recommendations.length})
                      </h5>
                      <div className="space-y-3">
                        {selectedDetail.recommendations.map((rec) => (
                          <RecommendedProviderCard
                            key={rec.provider_id}
                            recommendation={rec}
                            problemDescription={selectedDetail.problem_description}
                            historyId={selectedDetail.id}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Link Booking Modal */}
      {linkTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleLinkBooking}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Link Diagnosis to Booking</h3>
            <p className="text-xs text-slate-500">
              Select one of your existing bookings to associate with &ldquo;
              {linkTarget.primary_issue_title}&rdquo;.
            </p>
            {customerBookings.length === 0 ? (
              <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
                You have no bookings yet. Book a recommended provider first!
              </p>
            ) : (
              <select
                required
                value={selectedBookingId}
                onChange={(e) => setSelectedBookingId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white"
              >
                {customerBookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.booking_code} — {b.service_title} ({b.status})
                  </option>
                ))}
              </select>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLinkTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Cancel
              </button>
              {customerBookings.length > 0 && (
                <button
                  type="submit"
                  disabled={linking}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-60"
                >
                  {linking ? 'Linking...' : 'Link Booking'}
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Diagnosis History?"
        description={`Remove "${deleteTarget?.primary_issue_title}" from your diagnosis history?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
