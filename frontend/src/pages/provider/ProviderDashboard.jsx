import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  Wallet,
  Star,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import api from '../../services/api'
import { formatCurrency, formatDate, formatTime } from '../../utils/constants'
import StatusBadge from '../../components/StatusBadge'
import { LoadingSpinner } from '../../components/CommonUI'

export default function ProviderDashboard() {
  const [stats, setStats] = useState(null)
  const [recentBookings, setRecentBookings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/api/providers/me/dashboard'),
      api.get('/api/bookings?page_size=5'),
    ])
      .then(([st, bk]) => {
        setStats(st.data)
        setRecentBookings(bk.data?.items || [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Loading provider dashboard..." />

  const kpis = [
    { label: 'Pending Requests', value: stats?.pending_requests ?? 0, icon: Clock, color: 'bg-amber-50 text-amber-600' },
    { label: 'Active Jobs', value: stats?.active_jobs ?? 0, icon: CalendarCheck, color: 'bg-blue-50 text-blue-600' },
    { label: 'Completed Jobs', value: stats?.completed_jobs ?? 0, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Earnings', value: formatCurrency(stats?.total_earnings ?? 0), icon: Wallet, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Average Rating', value: `${Number(stats?.avg_rating ?? 0).toFixed(1)} ★`, icon: Star, color: 'bg-amber-50 text-amber-600' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Provider Dashboard</h1>
        <p className="text-sm text-slate-500">Monitor incoming requests, completed jobs, and revenue.</p>
      </div>

      {stats?.verification_status !== 'approved' && (
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            stats?.verification_status === 'rejected'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold">
                Verification Status: <span className="uppercase">{stats?.verification_status}</span>
              </p>
              <p className="text-xs mt-0.5">
                {stats?.verification_status === 'rejected'
                  ? `Reason: ${stats.rejection_reason}`
                  : 'Only admin-approved providers appear in public customer search. Upload your documents to speed up approval.'}
              </p>
            </div>
          </div>
          <Link
            to="/provider/profile"
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-bold shrink-0"
          >
            Manage Verification
          </Link>
        </div>
      )}

      {stats?.verification_status === 'approved' && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex items-center gap-2.5 text-sm text-emerald-800">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Your profile is <strong>Verified &amp; Live</strong> in customer search results.</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className={`w-9 h-9 rounded-xl ${k.color} flex items-center justify-center mb-3`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-xs font-medium text-slate-500">{k.label}</p>
              <p className="text-xl font-extrabold text-slate-900 mt-0.5">{k.value}</p>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h2 className="font-bold text-slate-900 mb-4">Monthly Earnings</h2>
          {stats?.monthly_earnings?.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthly_earnings}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="earnings" fill="#2563eb" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              No paid earnings recorded yet.
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Recent Booking Requests</h2>
            <Link
              to="/provider/bookings"
              className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              Manage All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">No bookings yet.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentBookings.map((b) => (
                <Link
                  key={b.id}
                  to={`/bookings/${b.id}`}
                  className="p-4 hover:bg-slate-50 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-500">{b.booking_code}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="font-bold text-slate-900 text-sm mt-1">{b.service_title}</p>
                    <p className="text-xs text-slate-500">
                      {b.customer_name} • {formatDate(b.scheduled_date)} {formatTime(b.scheduled_time)}
                    </p>
                  </div>
                  <span className="font-bold text-sm text-slate-900">
                    {formatCurrency(b.quoted_amount)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
