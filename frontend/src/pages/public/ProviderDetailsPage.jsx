import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import {
  MapPin,
  ShieldCheck,
  Clock,
  Calendar,
  Heart,
  CheckCircle2,
  ArrowLeft,
  CreditCard,
  Banknote,
} from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { formatCurrency, formatDate, formatTime, WEEKDAYS } from '../../utils/constants'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import RatingStars from '../../components/RatingStars'
import ProviderMap from '../../components/ProviderMap'
import { LoadingSpinner } from '../../components/CommonUI'

export default function ProviderDetailsPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { showToast } = useToast()

  const [provider, setProvider] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedServiceId, setSelectedServiceId] = useState('')
  const [scheduledDate, setScheduledDate] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split('T')[0]
  })
  const [slots, setSlots] = useState([])
  const [isWorkingDay, setIsWorkingDay] = useState(true)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [selectedTime, setSelectedTime] = useState('')
  const [serviceAddress, setServiceAddress] = useState('')
  const [serviceCity, setServiceCity] = useState('Perambalur')
  const [problemDescription, setProblemDescription] = useState(
    () => searchParams.get('problem') || ''
  )
  const [paymentMethod, setPaymentMethod] = useState('demo_online')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setLoading(true)
    api
      .get(`/api/providers/${id}`)
      .then(({ data }) => {
        setProvider(data)
        const preselected = searchParams.get('service')
        if (preselected && data.services?.some((s) => String(s.id) === preselected)) {
          setSelectedServiceId(preselected)
        } else if (data.services?.length > 0) {
          setSelectedServiceId(String(data.services[0].id))
        }
      })
      .catch((err) => showToast(getErrorMessage(err, 'Provider not found'), 'error'))
      .finally(() => setLoading(false))
  }, [id, searchParams, showToast])

  useEffect(() => {
    if (isAuthenticated && user?.role === 'customer') {
      api
        .get('/api/customers/profile')
        .then(({ data }) => {
          if (data.address_line) setServiceAddress(data.address_line)
          if (data.city) setServiceCity(data.city)
        })
        .catch(() => {})
    }
  }, [isAuthenticated, user])

  useEffect(() => {
    if (!id || !scheduledDate) return
    setSlotsLoading(true)
    setSelectedTime('')
    api
      .get(`/api/providers/${id}/slots?date=${scheduledDate}`)
      .then(({ data }) => {
        setIsWorkingDay(data.is_working_day)
        setSlots(data.slots || [])
      })
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false))
  }, [id, scheduledDate])

  const handleToggleSave = async () => {
    if (!isAuthenticated || user?.role !== 'customer') {
      showToast('Please sign in as a customer to save providers.', 'info')
      return
    }
    try {
      if (provider.is_saved) {
        await api.delete(`/api/customers/saved-providers/${provider.id}`)
      } else {
        await api.post(`/api/customers/saved-providers/${provider.id}`)
      }
      setProvider((p) => ({ ...p, is_saved: !p.is_saved }))
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const handleBookingSubmit = async (e) => {
    e.preventDefault()
    if (!isAuthenticated) {
      showToast('Please sign in as a customer to book a service.', 'info')
      navigate('/login')
      return
    }
    if (user?.role !== 'customer') {
      showToast('Only customer accounts can create bookings.', 'error')
      return
    }
    if (!selectedServiceId || !selectedTime) {
      showToast('Please choose a service and an available time slot.', 'error')
      return
    }

    setSubmitting(true)
    try {
      const { data } = await api.post('/api/bookings', {
        provider_id: provider.id,
        provider_service_id: Number(selectedServiceId),
        scheduled_date: scheduledDate,
        scheduled_time: `${selectedTime}:00`,
        service_address: serviceAddress,
        service_city: serviceCity,
        problem_description: problemDescription,
        payment_method: paymentMethod,
      })
      const diagnosisId = searchParams.get('diagnosis_id')
      if (diagnosisId) {
        await api
          .patch(`/api/diagnosis/history/${diagnosisId}/link-booking`, {
            booking_id: data.id,
          })
          .catch(() => {})
      }
      showToast(`Booking ${data.booking_code} submitted!`, 'success')
      navigate(`/bookings/${data.id}`)
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not complete booking'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading provider profile..." />
  if (!provider) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-slate-600">Provider profile could not be loaded.</p>
        <Link to="/providers" className="text-blue-600 font-semibold mt-3 inline-block">
          Back to Search
        </Link>
      </div>
    )
  }

  const selectedService = provider.services?.find((s) => String(s.id) === String(selectedServiceId))

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Link
        to="/providers"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Providers
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Profile Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                {provider.avatar_url ? (
                  <img
                    src={provider.avatar_url}
                    alt={provider.business_name}
                    className="w-18 h-18 rounded-2xl object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-18 h-18 rounded-2xl bg-blue-600 text-white text-xl font-bold flex items-center justify-center shrink-0">
                    {provider.business_name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl font-extrabold text-slate-900">
                      {provider.business_name}
                    </h1>
                    {provider.verification_status === 'approved' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
                        <ShieldCheck className="w-3.5 h-3.5" /> Verified
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 mt-0.5">{provider.full_name}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <RatingStars
                      rating={provider.avg_rating}
                      count={provider.total_reviews}
                      size="md"
                    />
                    <span className="text-xs text-slate-500">
                      • {provider.total_completed_jobs} completed jobs
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleSave}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold self-start ${
                  provider.is_saved
                    ? 'bg-rose-50 border-rose-200 text-rose-600'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Heart className={`w-4 h-4 ${provider.is_saved ? 'fill-rose-500' : ''}`} />
                {provider.is_saved ? 'Saved' : 'Save'}
              </button>
            </div>

            <p className="mt-5 text-sm text-slate-700 leading-relaxed">{provider.bio}</p>

            <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block">Experience</span>
                <span className="font-bold text-slate-900 text-sm">
                  {provider.experience_years} Years
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Service Hub</span>
                <span className="font-bold text-slate-900 text-sm">
                  {provider.base_city || 'Local'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Coverage Radius</span>
                <span className="font-bold text-slate-900 text-sm">
                  Up to {provider.coverage_radius_km} km
                </span>
              </div>
            </div>
          </div>

          {/* Services Offered */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Services &amp; Pricing</h2>
            <div className="space-y-3">
              {provider.services?.map((svc) => (
                <div
                  key={svc.id}
                  onClick={() => setSelectedServiceId(String(svc.id))}
                  className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-4 ${
                    String(selectedServiceId) === String(svc.id)
                      ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600'
                      : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">
                      {svc.category_name}
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm mt-0.5">{svc.title}</h3>
                    {svc.description && (
                      <p className="text-xs text-slate-600 mt-1">{svc.description}</p>
                    )}
                    <p className="text-xs text-slate-400 mt-1.5 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Est. {svc.duration_minutes} mins
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-base font-extrabold text-slate-900">
                      {formatCurrency(svc.price)}
                    </span>
                    <span className="block text-[11px] text-slate-500">per {svc.price_unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Working Hours & Map */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h3 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600" /> Weekly Working Hours
              </h3>
              <div className="space-y-2 text-xs">
                {WEEKDAYS.map((dayName, idx) => {
                  const slot = provider.availability?.find((a) => a.day_of_week === idx)
                  return (
                    <div key={dayName} className="flex justify-between py-1 border-b border-slate-100 last:border-0">
                      <span className="font-medium text-slate-700">{dayName}</span>
                      {slot && slot.is_available ? (
                        <span className="text-emerald-700 font-semibold">
                          {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                        </span>
                      ) : (
                        <span className="text-slate-400">Closed</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            <div>
              {provider.latitude && provider.longitude ? (
                <ProviderMap providers={[provider]} height="250px" zoom={13} />
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500 h-full flex items-center justify-center">
                  <MapPin className="w-4 h-4 mr-1" /> Service coverage: {provider.base_city}
                </div>
              )}
            </div>
          </div>

          {/* Customer Reviews */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              Customer Reviews ({provider.reviews?.length || 0})
            </h2>
            {provider.reviews?.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet for this provider.</p>
            ) : (
              <div className="space-y-4">
                {provider.reviews.map((rev) => (
                  <div key={rev.id} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {rev.customer_name}
                      </span>
                      <span className="text-xs text-slate-400">{formatDate(rev.created_at)}</span>
                    </div>
                    <div className="mt-1">
                      <RatingStars rating={rev.rating} showValue={false} />
                    </div>
                    {rev.comment && <p className="mt-2 text-sm text-slate-600">{rev.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Booking Form Column */}
        <div className="lg:col-span-5 lg:sticky lg:top-22">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-slate-900">Book an Appointment</h2>
            <p className="text-xs text-slate-500 mt-1">
              Select a service, date, and open slot to send a booking request.
            </p>

            <form onSubmit={handleBookingSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Selected Service
                </label>
                <select
                  required
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {provider.services?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} — {formatCurrency(s.price)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Preferred Date
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Available Time Slots
                </label>
                {slotsLoading ? (
                  <p className="text-xs text-slate-500">Checking live slot availability...</p>
                ) : !isWorkingDay ? (
                  <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                    Provider does not operate on this day. Please choose another date.
                  </p>
                ) : slots.length === 0 ? (
                  <p className="text-xs text-slate-500">No slots configured for this day.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {slots.map((slot) => (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedTime(slot.time)}
                        className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors ${
                          !slot.available
                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                            : selectedTime === slot.time
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                        }`}
                      >
                        {formatTime(slot.time)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Service Address
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={serviceAddress}
                  onChange={(e) => setServiceAddress(e.target.value)}
                  placeholder="House/Flat No, Street, Landmark"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={serviceCity}
                  onChange={(e) => setServiceCity(e.target.value)}
                  placeholder="Perambalur"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Describe the Problem
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={problemDescription}
                  onChange={(e) => setProblemDescription(e.target.value)}
                  placeholder="Explain the issue or appliance details..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Payment Preference
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('demo_online')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      paymentMethod === 'demo_online'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" /> Demo Online
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      paymentMethod === 'cash'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <Banknote className="w-4 h-4" /> Cash on Visit
                  </button>
                </div>
              </div>

              {selectedService && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">Estimated Service Charge</span>
                  <span className="text-lg font-extrabold text-slate-900">
                    {formatCurrency(selectedService.price)}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !provider.is_available}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting
                  ? 'Confirming Booking...'
                  : provider.is_available
                  ? 'Confirm Booking Request'
                  : 'Provider Currently Unavailable'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
