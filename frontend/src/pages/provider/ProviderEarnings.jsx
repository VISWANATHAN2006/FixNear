import { useEffect, useState } from 'react'
import { Wallet, Clock } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import api from '../../services/api'
import { formatCurrency, formatDate } from '../../utils/constants'
import StatusBadge from '../../components/StatusBadge'
import { LoadingSpinner } from '../../components/CommonUI'

export default function ProviderEarnings() {
  const [stats, setStats] = useState(null)
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/api/providers/me/dashboard'),
      api.get('/api/payments?page_size=50'),
    ])
      .then(([st, pay]) => {
        setStats(st.data)
        setPayments(pay.data?.items || [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Loading earnings..." />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Earnings &amp; Payouts</h1>
        <p className="text-sm text-slate-500">Track completed job revenue and pending customer payments.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Total Paid Earnings</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {formatCurrency(stats?.total_earnings ?? 0)}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Pending Collection</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {formatCurrency(stats?.pending_earnings ?? 0)}
            </p>
          </div>
        </div>
      </div>

      {stats?.monthly_earnings?.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="font-bold text-slate-900 mb-4">Monthly Revenue Trend</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthly_earnings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="earnings" fill="#2563eb" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">Payment History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{p.booking_code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{p.service_title}</td>
                  <td className="px-4 py-3 text-slate-600">{p.customer_name}</td>
                  <td className="px-4 py-3 capitalize text-xs">{p.payment_method}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.payment_status} />
                  </td>
                  <td className="px-4 py-3 text-right font-bold">{formatCurrency(p.amount)}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.created_at)}</td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No payment records yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
