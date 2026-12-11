import { Link } from 'react-router-dom'
import {
  MapPin,
  ShieldCheck,
  Clock,
  Sparkles,
  Calendar,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'
import RatingStars from './RatingStars'
import { formatCurrency, formatTime } from '../utils/constants'

export default function RecommendedProviderCard({
  recommendation,
  problemDescription = '',
  historyId = null,
}) {
  const {
    provider_id,
    business_name,
    provider_name,
    base_city,
    base_state,
    experience_years,
    avg_rating,
    total_reviews,
    total_completed_jobs,
    distance_km,
    open_slots_on_date,
    next_open_slot,
    matched_service,
    match_score,
    score_breakdown,
    explanation_reasons,
  } = recommendation

  const bookParams = new URLSearchParams()
  if (matched_service?.id) bookParams.set('service', String(matched_service.id))
  if (problemDescription.trim()) bookParams.set('problem', problemDescription.trim())
  if (historyId) bookParams.set('diagnosis_id', String(historyId))
  const bookUrl = `/providers/${provider_id}?${bookParams.toString()}`

  const scoreBars = [
    { label: 'Skill', value: score_breakdown?.skill_score ?? 0, max: 35 },
    { label: 'Distance', value: score_breakdown?.distance_score ?? 0, max: 25 },
    { label: 'Rating', value: score_breakdown?.rating_score ?? 0, max: 20 },
    { label: 'Availability', value: score_breakdown?.availability_score ?? 0, max: 10 },
    { label: 'Price Fit', value: score_breakdown?.price_score ?? 0, max: 10 },
  ]

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-bold text-slate-900">{business_name}</h3>
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" title="Verified Provider" />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {provider_name} • {experience_years} yrs experience • {total_completed_jobs} jobs done
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <RatingStars rating={avg_rating} count={total_reviews} />
              <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                {base_city || 'Local'}
                {base_state ? `, ${base_state}` : ''}
              </span>
              {distance_km !== null && distance_km !== undefined && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                  {distance_km} km away
                </span>
              )}
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold self-start shrink-0 shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            {Math.round(match_score)}% Match
          </div>
        </div>

        {/* Matched Service */}
        {matched_service && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wide text-blue-600">
                Matched Service • {matched_service.category_name || 'Service'}
              </span>
              <p className="font-bold text-slate-900 text-sm">{matched_service.title}</p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {matched_service.duration_minutes} mins
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  {open_slots_on_date > 0
                    ? `${open_slots_on_date} open slot(s)${
                        next_open_slot ? ` (next ${formatTime(next_open_slot)})` : ''
                      }`
                    : 'Check schedule'}
                </span>
              </div>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <span className="text-base font-extrabold text-slate-900">
                {formatCurrency(matched_service.price)}
              </span>
              <span className="block text-[11px] text-slate-500">
                per {matched_service.price_unit}
              </span>
            </div>
          </div>
        )}

        {/* Score Breakdown */}
        {score_breakdown && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {scoreBars.map((bar) => {
              const pct = Math.min(100, Math.round((bar.value / bar.max) * 100))
              return (
                <div key={bar.label} className="bg-slate-50/70 rounded-lg p-2 border border-slate-100">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                    <span>{bar.label}</span>
                    <span>
                      {bar.value}/{bar.max}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Explanation Reasons */}
        {explanation_reasons?.length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
              Why Recommended
            </p>
            <ul className="space-y-1">
              {explanation_reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2.5">
        <Link
          to={`/providers/${provider_id}`}
          className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          View Provider
        </Link>
        <Link
          to={bookUrl}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
        >
          Book Service <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  )
}
