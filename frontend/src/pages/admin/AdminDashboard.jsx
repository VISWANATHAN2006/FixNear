import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Briefcase,
  ShieldAlert,
  ShieldCheck,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  IndianRupee,
  ArrowRight,
} from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import api from '../../services/api'
import { formatCurrency, formatDate } from '../../utils/constants'
import { LoadingSpinner } from '../../components/CommonUI'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [reports, setReports] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.get('/api/admin/dashboard'), api.get('/api/admin/reports')])
      .then(([st, rep]) => {
        setStats(st.data)
        setReports(rep.data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Loading admin overview..." />

  const cards = [
    { label: 'Total Customers', value: stats?.total_customers ?? 0, icon: Users, color: 'bg-blue-50 text-blue-600' },
    { label: 'Total Providers', value: stats?.total_providers ?? 0, icon: Briefcase, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Pending Approvals', value: stats?.pending_provider_approvals ?? 0, icon: ShieldAlert, color: 'bg-amber-50 text-amber-600' },
    { label: 'Approved Providers', value: stats?.approved_providers ?? 0, icon: ShieldCheck, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Bookings', value: stats?.total_bookings ?? 0, icon: CalendarCheck, color: 'bg-sky-50 text-sky-600' },
    { label: 'Completed Jobs', value: stats?.completed_bookings ?? 0, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Cancelled Bookings', value: stats?.cancelled_bookings ?? 0, icon: XCircle, color: 'bg-rose-50 text-rose-600' },
    { label: 'Total Revenue', value: formatCurrency(stats?.total_revenue ?? 0), icon: IndianRupee, color: 'bg-violet-50 text-violet-600' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Admin Control Center</h1>
          <p className="text-sm text-slate-500">Live platform metrics, provider approvals, and activity logs.</p>
        </div>
        {(stats?.pending_provider_approvals ?? 0) > 0 && (
          <Link
            to="/admin/verification"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold self-start"
          >
            Review {stats.pending_provider_approvals} Pending Provider(s)
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className={`w-9 h-9 rounded-xl ${c.color} flex items-center justify-center mb-3`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-xs font-medium text-slate-500">{c.label}</p>
              <p className="text-xl font-extrabold text-slate-900 mt-0.5">{c.value}</p>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="font-bold text-slate-900 mb-4">Bookings by Category</h2>
          {reports?.bookings_by_category?.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reports.bookings_by_category}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-12 text-center">No booking data yet.</p>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="font-bold text-slate-900 mb-4">Recent Platform Activity</h2>
          <div className="space-y-3">
            {stats?.recent_activities?.map((act, idx) => (
              <div key={idx} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{act.title}</span>
                  <span className="text-[11px] text-slate-400">{formatDate(act.timestamp)}</span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">{act.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
