import { Star } from 'lucide-react'

export default function RatingStars({ rating = 0, size = 'sm', showValue = true, count = null }) {
  const num = Number(rating || 0)
  const iconSize = size === 'lg' ? 'w-5 h-5' : size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5'
  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconSize} ${
              star <= Math.round(num)
                ? 'fill-amber-400 text-amber-400'
                : 'fill-slate-100 text-slate-300'
            }`}
          />
        ))}
      </div>
      {showValue && (
        <span className="text-sm font-semibold text-slate-800">{num.toFixed(1)}</span>
      )}
      {count !== null && (
        <span className="text-xs text-slate-500">({count} {count === 1 ? 'review' : 'reviews'})</span>
      )}
    </div>
  )
}
