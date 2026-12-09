import { useCallback, useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { formatDate } from '../../utils/constants'
import { useToast } from '../../context/ToastContext'
import { LoadingSpinner } from '../../components/CommonUI'

export default function AdminCustomers() {
  const { showToast } = useToast()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page_size: '50' })
      if (q.trim()) params.set('q', q.trim())
      const { data } = await api.get(`/api/admin/customers?${params.toString()}`)
      setCustomers(data.items || [])
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }, [q, showToast])

  useEffect(() => {
    load()
  }, [load])

  const toggleActive = async (userId, currentActive) => {
    try {
      await api.patch(`/api/admin/users/${userId}/status`, { is_active: !currentActive })
      showToast(`Customer account ${currentActive ? 'deactivated' : 'activated'}.`, 'info')
      load()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Manage Customers</h1>
          <p className="text-sm text-slate-500">View customer accounts and manage active status.</p>
        </div>
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, phone..."
            className="w-full text-sm focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading customers..." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Bookings</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{c.full_name}</p>
                      <p className="text-xs text-slate-400">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{c.phone || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{c.city || '—'}</td>
                    <td className="px-4 py-3 font-semibold">{c.total_bookings}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(c.created_at)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-bold ${
                          c.is_active ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleActive(c.id, c.is_active)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-100"
                      >
                        {c.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
