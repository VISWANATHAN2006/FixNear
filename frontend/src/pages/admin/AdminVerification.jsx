import { useCallback, useEffect, useState } from 'react'
import { Check, X, FileText, ShieldCheck } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import { EmptyState, LoadingSpinner } from '../../components/CommonUI'

export default function AdminVerification() {
  const { showToast } = useToast()
  const [providers, setProviders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending')
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page_size: '50' })
      if (filter !== 'all') params.set('verification_status', filter)
      const { data } = await api.get(`/api/admin/providers?${params.toString()}`)
      setProviders(data.items || [])
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }, [filter, showToast])

  useEffect(() => {
    load()
  }, [load])

  const handleApprove = async (id) => {
    try {
      await api.post(`/api/admin/providers/${id}/verify`, { status: 'approved' })
      showToast('Provider approved and now live in search!', 'success')
      load()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const handleReject = async (e) => {
    e.preventDefault()
    try {
      await api.post(`/api/admin/providers/${rejectTarget.id}/verify`, {
        status: 'rejected',
        rejection_reason: rejectReason,
      })
      showToast('Provider rejected.', 'info')
      setRejectTarget(null)
      setRejectReason('')
      load()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Provider Verification</h1>
          <p className="text-sm text-slate-500">Inspect uploaded documents and approve/reject providers.</p>
        </div>

        <div className="flex gap-2">
          {['pending', 'approved', 'rejected', 'all'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize border ${
                filter === f
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading verification queue..." />
      ) : providers.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No providers in this queue"
          description="All pending provider applications have been reviewed."
        />
      ) : (
        <div className="space-y-4">
          {providers.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-lg">{p.business_name}</h3>
                    <StatusBadge status={p.verification_status} />
                  </div>
                  <p className="text-sm text-slate-600">
                    {p.full_name} • {p.email} • {p.phone}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    City: {p.base_city} • Experience: {p.experience_years} yrs • Coverage:{' '}
                    {p.coverage_radius_km} km
                  </p>
                </div>

                <div className="flex gap-2 shrink-0">
                  {p.verification_status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleApprove(p.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <Check className="w-4 h-4" /> Approve Provider
                    </button>
                  )}
                  {p.verification_status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => setRejectTarget(p)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100"
                    >
                      <X className="w-4 h-4" /> Reject
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                <p className="text-xs font-bold text-slate-600 uppercase mb-2">
                  Uploaded Documents ({p.documents?.length || 0})
                </p>
                {p.documents?.length === 0 ? (
                  <p className="text-xs text-slate-400">No documents uploaded yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {p.documents.map((d) => (
                      <a
                        key={d.id}
                        href={d.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-blue-600 hover:border-blue-400"
                      >
                        <FileText className="w-4 h-4" />
                        <span>{d.document_name}</span>
                        <StatusBadge status={d.status} />
                      </a>
                    ))}
                  </div>
                )}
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
              Reject {rejectTarget.business_name}
            </h3>
            <textarea
              required
              minLength={3}
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain what needs to be corrected..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Cancel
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
