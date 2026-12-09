import { useEffect, useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import api, { getErrorMessage } from '../../services/api'
import { formatDate } from '../../utils/constants'
import { useToast } from '../../context/ToastContext'
import { EmptyState, LoadingSpinner } from '../../components/CommonUI'

export default function NotificationsPage() {
  const { showToast } = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api
      .get('/api/notifications')
      .then(({ data }) => setItems(data.items || []))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const markRead = async (id) => {
    await api.post(`/api/notifications/${id}/read`)
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
  }

  const markAllRead = async () => {
    await api.post('/api/notifications/read-all')
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
    showToast('All notifications marked as read.', 'success')
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">Real-time updates on bookings, payments, and verification.</p>
        </div>
        {items.some((n) => !n.is_read) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
          >
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="No notifications to show right now."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markRead(n.id)}
              className={`rounded-2xl border p-4 transition-colors cursor-pointer ${
                n.is_read
                  ? 'bg-white border-slate-200'
                  : 'bg-blue-50/60 border-blue-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600" />}
                    <h3 className="font-bold text-slate-900 text-sm">{n.title}</h3>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                  {n.related_booking_id && (
                    <Link
                      to={`/bookings/${n.related_booking_id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-block mt-2 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      View Booking Details →
                    </Link>
                  )}
                </div>
                <span className="text-xs text-slate-400 shrink-0">{formatDate(n.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
