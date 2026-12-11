import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, CheckCircle2, Clock, Heart, Wallet, Search, ArrowRight, Stethoscope } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency, formatDate, formatTime } from '../../utils/constants'
import StatusBadge from '../../components/StatusBadge'
import { LoadingSpinner } from '../../components/CommonUI'

export default function CustomerDashboard() {
  const [stats, setStats] = useState(null)
  const [recentBookings, setRecentBookings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/api/customers/dashboard'),
      api.get('/api/bookings?page_size=5'),
    ])
      .then(([st, bk]) => {
        setStats(st.data)
        setRecentBookings(bk.data?.items || [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Loading customer dashboard..." />

  const kpis = [
    { label: 'Total Bookings', value: stats?.total_bookings ?? 0, icon: CalendarCheck, color: 'bg-blue-50 text-blue-600' },
    { label: 'Active Requests', value: stats?.active_bookings ?? 0, icon: Clock, color: 'bg-amber-50 text-amber-600' },
    { label: 'Completed Jobs', value: stats?.completed_bookings ?? 0, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Saved Providers', value: stats?.saved_providers_count ?? 0, icon: Heart, color: 'bg-rose-50 text-rose-600' },
    { label: 'Total Spent', value: formatCurrency(stats?.total_spent ?? 0), icon: Wallet, color: 'bg-indigo-50 text-indigo-600' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Customer Dashboard</h1>
          <p className="text-sm text-slate-500">Track your bookings, payments, and saved technicians.</p>
        </div>
        <div className="flex flex-wrap gap-2.5 self-start">
          <Link
            to="/diagnosis"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-semibold"
          >
            <Stethoscope className="w-4 h-4" /> Smart Diagnosis
          </Link>
          <Link
            to="/providers"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            <Search className="w-4 h-4" /> Find a Provider
          </Link>
        </div>
      </div>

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

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-slate-900">Recent Bookings</h2>
          <Link
            to="/customer/bookings"
            className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No bookings yet. Browse verified local providers to schedule your first service!
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentBookings.map((b) => (
              <Link
                key={b.id}
                to={`/bookings/${b.id}`}
                className="p-4 hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-slate-500">
                      {b.booking_code}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="font-bold text-slate-900 text-sm mt-1">
                    {b.service_title} — {b.provider_business_name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDate(b.scheduled_date)} at {formatTime(b.scheduled_time)}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-bold text-slate-900 text-sm">{formatCurrency(b.quoted_amount)}</p>
                  <p className="text-xs text-slate-500 capitalize">Payment: {b.payment_status}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
