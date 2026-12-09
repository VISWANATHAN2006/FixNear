import { STATUS_COLORS } from '../utils/constants'

export default function StatusBadge({ status, className = '' }) {
  const color = STATUS_COLORS[status] || 'bg-slate-100 text-slate-700 border-slate-200'
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${color} ${className}`}
    >
      {status}
    </span>
  )
}
