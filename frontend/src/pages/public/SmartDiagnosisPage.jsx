import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Stethoscope,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  IndianRupee,
  Crosshair,
  MapPin,
  HelpCircle,
  History,
  CheckCircle2,
  Info,
  Wrench,
} from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { CITY_PRESETS, formatCurrency } from '../../utils/constants'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import RecommendedProviderCard from '../../components/RecommendedProviderCard'
import { EmptyState, LoadingSpinner } from '../../components/CommonUI'

const CATEGORY_EXAMPLES = {
  electricians: 'My main MCB keeps tripping and there are sparks near the switchboard',
  plumbers: 'Bathroom pipe is leaking heavily near the tap joint',
  'ac-technicians': 'Split AC is running but not cooling and blowing warm air',
  mechanics: 'Bike is not starting and battery seems dead',
  carpenters: 'Bedroom wooden door lock is jammed and latch is stuck',
  painters: 'Ceiling has dampness and paint is peeling off the wall',
  'house-cleaning': 'Need deep kitchen degreasing and chimney cleaning',
  'appliance-tech-repair': 'Washing machine is not spinning or draining water',
}

export default function SmartDiagnosisPage() {
  const { user, isAuthenticated } = useAuth()
  const { showToast } = useToast()

  const [categories, setCategories] = useState([])
  const [selectedCategorySlug, setSelectedCategorySlug] = useState('')
  const [problemDescription, setProblemDescription] = useState('')
  const [city, setCity] = useState('Perambalur')
  const [selectedPreset, setSelectedPreset] = useState('')
  const [coords, setCoords] = useState({ lat: null, lng: null })
  const [preferredDate, setPreferredDate] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split('T')[0]
  })

  const [validationError, setValidationError] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    api
      .get('/api/categories')
      .then(({ data }) => setCategories(data || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (isAuthenticated && user?.role === 'customer') {
      api
        .get('/api/customers/profile')
        .then(({ data }) => {
          if (data.city) setCity(data.city)
          if (data.latitude && data.longitude) {
            setCoords({ lat: data.latitude, lng: data.longitude })
          }
        })
        .catch(() => {})
    }
  }, [isAuthenticated, user])

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation is not supported on this device.', 'error')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        })
        setSelectedPreset('')
        showToast('GPS coordinates captured for distance matching!', 'success')
      },
      () => {
        showToast('Location permission denied. You can choose an area preset or type your city.', 'info')
      }
    )
  }

  const handlePresetChange = (e) => {
    const val = e.target.value
    setSelectedPreset(val)
    if (!val) {
      setCoords({ lat: null, lng: null })
      return
    }
    const preset = CITY_PRESETS.find((p) => p.label === val)
    if (preset) {
      setCity(preset.city)
      setCoords({ lat: preset.lat, lng: preset.lng })
    }
  }

  const applySamplePrompt = (text) => {
    setProblemDescription(text)
    setValidationError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmed = problemDescription.trim()
    if (trimmed.length < 5) {
      setValidationError('Please describe your repair issue with at least 5 characters.')
      return
    }
    setValidationError('')
    setAnalyzing(true)

    try {
      const payload = {
        problem_description: trimmed,
        city: city.trim() || null,
        latitude: coords.lat,
        longitude: coords.lng,
        preferred_date: preferredDate || null,
        max_results: 5,
        save_history: true,
      }
      const { data } = await api.post('/api/diagnosis/analyze', payload)
      setResult(data)
      if (data.saved_to_history) {
        showToast('Diagnosis complete and saved to your history.', 'success')
      } else {
        showToast('Diagnosis complete!', 'success')
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to analyze repair problem'), 'error')
    } finally {
      setAnalyzing(false)
    }
  }

  const severityBadgeClass = (sev) => {
    if (sev === 'High') return 'bg-rose-50 text-rose-700 border-rose-200'
    if (sev === 'Medium') return 'bg-amber-50 text-amber-700 border-amber-200'
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }

  const selectedCatObj = categories.find((c) => c.slug === selectedCategorySlug)
  const mismatchCategoryNotice =
    result &&
    !result.insufficient_info &&
    selectedCategorySlug &&
    result.primary_issue?.category_slug &&
    selectedCategorySlug !== result.primary_issue.category_slug

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200 mb-2">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Rule-Based Preliminary Repair Diagnosis</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Smart Repair Diagnosis &amp; Provider Matching
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Describe what went wrong to identify likely repair issues, safety precautions, an
            approximate cost range, and the best-matched local professionals.
          </p>
        </div>

        {isAuthenticated && user?.role === 'customer' && (
          <Link
            to="/customer/diagnoses"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold self-start shrink-0"
          >
            <History className="w-4 h-4 text-blue-600" />
            View Diagnosis History
          </Link>
        )}
      </div>

      {/* Guest Info Banner */}
      {(!isAuthenticated || user?.role !== 'customer') && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-blue-900">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              You can run diagnoses as a guest.{' '}
              <strong>Diagnosis history is only saved for logged-in customer accounts.</strong>
            </span>
          </div>
          {!isAuthenticated && (
            <Link to="/login" className="font-bold text-blue-700 hover:underline shrink-0">
              Sign in to Save History →
            </Link>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Diagnosis Input Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 lg:sticky lg:top-20"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Service Category (Optional Hint)
            </label>
            <select
              value={selectedCategorySlug}
              onChange={(e) => setSelectedCategorySlug(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Auto-detect from description</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Describe the Repair Problem *
              </label>
              <span className="text-[11px] text-slate-400">
                {problemDescription.length}/2000
              </span>
            </div>
            <textarea
              rows={4}
              value={problemDescription}
              onChange={(e) => {
                setProblemDescription(e.target.value)
                if (validationError) setValidationError('')
              }}
              placeholder="Describe the appliance, symptom, noise, leak, or warning sign (e.g., Split AC blowing warm air and leaking water)..."
              className={`w-full rounded-xl border p-3.5 text-sm focus:outline-none focus:ring-2 ${
                validationError
                  ? 'border-rose-300 focus:ring-rose-500'
                  : 'border-slate-200 focus:ring-blue-500'
              }`}
            />
            {validationError && (
              <p className="text-xs text-rose-600 mt-1">{validationError}</p>
            )}

            {/* Quick Example Chips */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedCategorySlug && CATEGORY_EXAMPLES[selectedCategorySlug] ? (
                <button
                  type="button"
                  onClick={() => applySamplePrompt(CATEGORY_EXAMPLES[selectedCategorySlug])}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium text-left"
                >
                  Try example: &ldquo;{CATEGORY_EXAMPLES[selectedCategorySlug]}&rdquo;
                </button>
              ) : (
                ['electricians', 'ac-technicians', 'plumbers'].map((slug) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => applySamplePrompt(CATEGORY_EXAMPLES[slug])}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700 font-medium"
                  >
                    {slug === 'electricians'
                      ? 'Example: MCB sparks'
                      : slug === 'ac-technicians'
                      ? 'Example: AC not cooling'
                      : 'Example: Pipe leak'}
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Location & Coordinates */}
          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Location / Address Area
              </label>
              <div className="flex gap-2">
                <select
                  value={selectedPreset}
                  onChange={handlePresetChange}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Perambalur Area Preset (Optional)</option>
                  {CITY_PRESETS.map((p) => (
                    <option key={p.label} value={p.label}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleUseGPS}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold hover:bg-blue-100 shrink-0"
                >
                  <Crosshair className="w-3.5 h-3.5" /> GPS
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Perambalur"
                    className="w-full text-sm focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Preferred Date
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {coords.lat !== null && coords.lng !== null && (
              <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <span>
                  Coordinates active for distance scoring ({coords.lat}, {coords.lng})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCoords({ lat: null, lng: null })
                    setSelectedPreset('')
                  }}
                  className="underline font-semibold ml-2"
                >
                  Clear
                </button>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={analyzing}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            {analyzing ? 'Analyzing Problem...' : 'Analyze Problem'}
          </button>
        </form>

        {/* Results Column */}
        <div className="lg:col-span-7 space-y-6">
          {analyzing ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8">
              <LoadingSpinner label="Running rule-based diagnosis and matching providers..." />
            </div>
          ) : !result ? (
            <EmptyState
              icon={Stethoscope}
              title="Describe your repair problem to begin"
              description="Enter your issue on the left and click Analyze Problem to see preliminary issue identification, safety advice, approximate cost range, and ranked local providers."
            />
          ) : (
            <>
              {/* Saved / Category mismatch notice */}
              {result.saved_to_history && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-800">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Saved to your Diagnosis History (#{result.history_id})
                  </span>
                  <Link to="/customer/diagnoses" className="font-bold underline">
                    Open History
                  </Link>
                </div>
              )}

              {mismatchCategoryNotice && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-800">
                  Note: You selected <strong>{selectedCatObj?.name}</strong>, while your symptom
                  description matched <strong>{result.primary_issue.category_name}</strong>.
                </div>
              )}

              {/* Safety Warnings */}
              {result.safety_warnings?.length > 0 && (
                <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-rose-800 font-extrabold text-sm">
                    <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
                    <span>Important Safety Warnings</span>
                  </div>
                  <ul className="space-y-1.5 text-sm text-rose-900 list-disc pl-5">
                    {result.safety_warnings.map((warn, idx) => (
                      <li key={idx}>{warn}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Insufficient Information Card */}
              {result.insufficient_info && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                    <HelpCircle className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>More Details Needed for a Specific Diagnosis</span>
                  </div>
                  <p className="text-xs text-amber-800">
                    Your description did not contain enough specific appliance or symptom keywords.
                    Try adding details answering these questions:
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-amber-900">
                    {result.follow_up_questions?.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Primary Diagnosis Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
                        {result.primary_issue.category_name}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${severityBadgeClass(
                          result.primary_issue.severity
                        )}`}
                      >
                        Severity: {result.primary_issue.severity}
                      </span>
                    </div>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {result.primary_issue.title}
                    </h2>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-[11px] uppercase font-bold text-slate-400 block">
                      Rule Match Confidence
                    </span>
                    <span className="text-lg font-extrabold text-blue-700">
                      {result.primary_issue.confidence_score}%
                    </span>
                  </div>
                </div>

                {result.primary_issue.matched_signals?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1.5">
                      Detected Symptom Signals
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.primary_issue.matched_signals.map((sig) => (
                        <span
                          key={sig}
                          className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
                        >
                          {sig}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {result.primary_issue.possible_causes?.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                      Possible Causes &amp; Diagnosis Explanation
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                      {result.primary_issue.possible_causes.map((cause, idx) => (
                        <li key={idx}>{cause}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.follow_up_questions?.length > 0 && !result.insufficient_info && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700">
                    <strong className="block mb-1">Recommended Next Steps:</strong>
                    {result.follow_up_questions.map((q, i) => (
                      <p key={i}>• {q}</p>
                    ))}
                  </div>
                )}

                {result.alternative_issues?.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">
                      Other Possible Related Issues
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {result.alternative_issues.map((alt) => (
                        <div
                          key={alt.issue_code}
                          className="rounded-xl border border-slate-200 p-3 text-xs bg-slate-50/50"
                        >
                          <div className="flex justify-between gap-2 font-bold text-slate-800">
                            <span>{alt.title}</span>
                            <span className="text-blue-600">{alt.confidence_score}%</span>
                          </div>
                          <p className="text-slate-500 mt-0.5">{alt.category_name}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-start gap-2 text-xs text-slate-600">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{result.disclaimer}</span>
                </div>
              </div>

              {/* Approximate Cost Estimation Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-blue-600" />
                    Repair Cost Estimate
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                    APPROXIMATE ESTIMATE (NOT GUARANTEED)
                  </span>
                </div>

                {result.cost_estimate.estimated_min_cost !== null &&
                result.cost_estimate.estimated_max_cost !== null ? (
                  <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-blue-800 block">
                        Estimated Repair Range
                      </span>
                      <span className="text-2xl font-extrabold text-slate-900">
                        {formatCurrency(result.cost_estimate.estimated_min_cost)} –{' '}
                        {formatCurrency(result.cost_estimate.estimated_max_cost)}
                      </span>
                    </div>
                    <span className="text-xs text-slate-600 max-w-xs">
                      Basis: {result.cost_estimate.estimation_basis}
                    </span>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-700">
                    <p className="font-semibold">{result.cost_estimate.price_range_text}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {result.cost_estimate.estimation_basis}
                    </p>
                  </div>
                )}

                <p className="text-xs text-slate-500">{result.cost_estimate.cost_disclaimer}</p>
              </div>

              {/* Recommended Providers */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Recommended Providers ({result.recommendations?.length || 0})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Evaluated {result.total_candidates_evaluated} approved provider(s) for{' '}
                      {result.target_date}.
                    </p>
                  </div>
                  <StatusBadge status="Rule-Ranked" />
                </div>

                {result.recommendations?.length === 0 ? (
                  <EmptyState
                    icon={Wrench}
                    title="No matching providers available"
                    description={
                      result.matching_note ||
                      'No approved providers matched this category or date right now.'
                    }
                    action={
                      <Link
                        to="/providers"
                        className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                      >
                        Browse All Providers
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-4">
                    {result.recommendations.map((rec) => (
                      <RecommendedProviderCard
                        key={rec.provider_id}
                        recommendation={rec}
                        problemDescription={problemDescription}
                        historyId={result.history_id}
                      />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
