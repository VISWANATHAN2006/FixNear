export const CURRENCY_SYMBOL = '₹'

export const formatCurrency = (amount) => {
  const num = Number(amount || 0)
  return `${CURRENCY_SYMBOL}${num.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

export const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export const formatTime = (timeStr) => {
  if (!timeStr) return '—'
  const [h, m] = String(timeStr).split(':')
  const hour = parseInt(h, 10)
  if (Number.isNaN(hour)) return timeStr
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const h12 = hour % 12 || 12
  return `${h12}:${m || '00'} ${ampm}`
}

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

export const CITY_PRESETS = [
  { label: 'Perambalur Town, Tamil Nadu', city: 'Perambalur', lat: 11.2342, lng: 78.8807 },
  { label: 'Thuraimangalam, Perambalur', city: 'Perambalur', lat: 11.2448, lng: 78.8752 },
  { label: 'Veppanthattai, Perambalur', city: 'Veppanthattai', lat: 11.3472, lng: 78.8286 },
  { label: 'Arumbavur, Perambalur', city: 'Arumbavur', lat: 11.3375, lng: 78.731 },
  { label: 'Kunnam, Perambalur', city: 'Kunnam', lat: 11.2356, lng: 79.0273 },
  { label: 'Padalur, Perambalur', city: 'Padalur', lat: 11.0908, lng: 78.822 },
  { label: 'Labbaikudikadu, Perambalur', city: 'Labbaikudikadu', lat: 11.3396, lng: 79.0195 },
  { label: 'Chettikulam, Perambalur', city: 'Chettikulam', lat: 11.1246, lng: 78.8295 },
]

export const STATUS_COLORS = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Accepted: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Progress': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  refunded: 'bg-purple-50 text-purple-700 border-purple-200',
}
