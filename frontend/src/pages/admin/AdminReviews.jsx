import { useEffect, useState } from 'react'
import { Eye, EyeOff, Trash2 } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { formatDate } from '../../utils/constants'
import { useToast } from '../../context/ToastContext'
import RatingStars from '../../components/RatingStars'
import { ConfirmDialog, LoadingSpinner } from '../../components/CommonUI'

export default function AdminReviews() {
  const { showToast } = useToast()
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = () => {
    setLoading(true)
    api
      .get('/api/admin/reviews?page_size=50')
      .then(({ data }) => setReviews(data.items || []))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const toggleVisibility = async (r) => {
    try {
      await api.patch(`/api/admin/reviews/${r.id}`, {
        is_visible: !r.is_visible,
        moderation_note: r.is_visible ? 'Hidden by admin moderation' : 'Restored by admin',
      })
      showToast(r.is_visible ? 'Review hidden from public view' : 'Review restored', 'info')
      load()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/reviews/${deleteTarget.id}`)
      showToast('Review deleted.', 'info')
      setDeleteTarget(null)
      load()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Review Moderation</h1>
        <p className="text-sm text-slate-500">Hide or remove inappropriate customer reviews.</p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading reviews..." />
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className={`bg-white rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                r.is_visible ? 'border-slate-200' : 'border-rose-200 bg-rose-50/40'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900 text-sm">{r.customer_name}</span>
                  <span className="text-xs text-slate-400">→</span>
                  <span className="font-semibold text-blue-700 text-sm">
                    {r.provider_business_name}
                  </span>
                  <span className="text-xs text-slate-400">({formatDate(r.created_at)})</span>
                  {!r.is_visible && (
                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[11px] font-bold">
                      HIDDEN
                    </span>
                  )}
                </div>
                <RatingStars rating={r.rating} />
                <p className="text-sm text-slate-700">{r.comment || 'No written comment.'}</p>
              </div>

              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleVisibility(r)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                >
                  {r.is_visible ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Hide
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Show
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(r)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Review Permanently?"
        description="This will remove the review and recalculate the provider's average rating."
        confirmLabel="Delete Review"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
