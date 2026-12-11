import { Link } from 'react-router-dom'
import { MapPin, ShieldCheck, Clock, Heart, ArrowRight } from 'lucide-react'
import RatingStars from './RatingStars'
import { formatCurrency } from '../utils/constants'

export default function ProviderCard({ provider, onToggleSave, showSave = true }) {
  const initials = (provider.business_name || provider.full_name || 'FN')
    .split(' ')
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase()

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-blue-200 transition-all flex flex-col justify-between overflow-hidden">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {provider.avatar_url ? (
              <img
                src={provider.avatar_url}
                alt={provider.business_name}
                className="w-13 h-13 rounded-xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-13 h-13 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white font-bold flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-slate-900 truncate">{provider.business_name}</h3>
                {provider.verification_status === 'approved' && (
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" title="Verified Provider" />
                )}
              </div>
              <p className="text-xs text-slate-500 truncate">{provider.full_name}</p>
            </div>
          </div>

          {showSave && onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(provider)}
              title={provider.is_saved ? 'Remove from saved' : 'Save provider'}
              className={`p-2 rounded-xl border transition-colors ${
                provider.is_saved
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-rose-500'
              }`}
            >
              <Heart className={`w-4 h-4 ${provider.is_saved ? 'fill-rose-500' : ''}`} />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <RatingStars rating={provider.avg_rating} count={provider.total_reviews} />
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs font-medium text-slate-600">
            {provider.total_completed_jobs} jobs done
          </span>
        </div>

        <p className="mt-3 text-sm text-slate-600 line-clamp-2 min-h-[2.5rem]">
          {provider.bio || 'Verified local service specialist available for doorstep appointments.'}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {provider.categories?.slice(0, 3).map((cat) => (
            <span
              key={cat}
              className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-medium"
            >
              {cat}
            </span>
          ))}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-blue-600" />
            <span>
              {provider.base_city || 'Perambalur'}
              {provider.base_state ? `, ${provider.base_state}` : ', Tamil Nadu'}
            </span>
            {provider.distance_km !== null && provider.distance_km !== undefined && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                {provider.distance_km} km away
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>{provider.experience_years} yrs exp</span>
          </div>
        </div>
      </div>

      <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between">
        <div>
          <span className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold block">
            Starting from
          </span>
          <span className="text-base font-bold text-slate-900">
            {provider.min_price ? formatCurrency(provider.min_price) : 'Quote'}
          </span>
        </div>
        <Link
          to={`/providers/${provider.id}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
        >
          View & Book
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  )
}
