import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../../services/api'
import { formatCurrency, formatDate } from '../../utils/constants'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import { LoadingSpinner } from '../../components/CommonUI'

export default function AdminPayments() {
  const { showToast } = useToast()
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ page_size: '50' })
    if (statusFilter) params.set('status', statusFilter)
    api
      .get(`/api/admin/payments?${params.toString()}`)
      .then(({ data }) => setPayments(data.items || []))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }, [statusFilter, showToast])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Payment Records</h1>
          <p className="text-sm text-slate-500">All recorded cash, demo online, and test gateway payments.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm self-start"
        >
          <option value="">All Payment Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading payment records..." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">{p.transaction_ref}</td>
                    <td className="px-4 py-3 font-mono text-xs">{p.booking_code}</td>
                    <td className="px-4 py-3">{p.customer_name}</td>
                    <td className="px-4 py-3 font-medium">{p.provider_business_name}</td>
                    <td className="px-4 py-3 capitalize text-xs">{p.payment_method}</td>
                    <td className="px-4 py-3 text-xs">
                      {p.is_simulated ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">Simulated</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700">Razorpay Test</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.payment_status} />
                    </td>
                    <td className="px-4 py-3 text-right font-bold">{formatCurrency(p.amount)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.created_at)}</td>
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
