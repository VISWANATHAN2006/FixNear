import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  MapPin,
  ShieldCheck,
  Clock,
  Star,
  ArrowRight,
  Zap,
  Droplets,
  Car,
  Wind,
  Hammer,
  Paintbrush,
  Sparkles,
  Cpu,
  Wrench,
  CheckCircle2,
} from 'lucide-react'
import api from '../../services/api'
import ProviderCard from '../../components/ProviderCard'
import { LoadingSpinner } from '../../components/CommonUI'

const ICON_MAP = {
  Zap,
  Droplets,
  Car,
  Wind,
  Hammer,
  Paintbrush,
  Sparkles,
  Cpu,
  Wrench,
}

export default function HomePage() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCity, setSelectedCity] = useState('')
  const [categories, setCategories] = useState([])
  const [featuredProviders, setFeaturedProviders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/api/categories'),
      api.get('/api/providers?sort_by=rating&page_size=6'),
    ])
      .then(([catRes, provRes]) => {
        setCategories(catRes.data || [])
        setFeaturedProviders(provRes.data?.items || [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    if (selectedCity.trim()) params.set('city', selectedCity.trim())
    navigate(`/providers?${params.toString()}`)
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-blue-800 to-slate-900 text-white">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-blue-100 mb-6">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>Admin-Verified Local Service Professionals</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Trusted home &amp; auto repair experts, right around your corner.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-blue-100 leading-relaxed max-w-2xl">
              Discover verified electricians, plumbers, AC technicians, mechanics, and cleaners near
              you. Compare transparent pricing, check live slot availability, and book in seconds.
            </p>

            {/* Quick Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 bg-white rounded-2xl p-2 shadow-xl flex flex-col sm:flex-row gap-2 text-slate-900"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3 py-2">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="What do you need fixed? (e.g. AC service, Plumber, MCB)"
                  className="w-full text-sm focus:outline-none placeholder:text-slate-400"
                />
              </div>
              <div className="sm:w-52 flex items-center gap-2 px-3 py-2 border-t sm:border-t-0 sm:border-l border-slate-200">
                <MapPin className="w-5 h-5 text-blue-600 shrink-0" />
                <input
                  type="text"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  placeholder="City (e.g. Perambalur)"
                  className="w-full text-sm focus:outline-none placeholder:text-slate-400"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors shrink-0"
              >
                Find Providers
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6 text-xs sm:text-sm text-blue-100">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  Distance-based Haversine matching
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  Interactive OpenStreetMap view
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  Verified customer reviews
                </span>
              </div>

              <Link
                to="/diagnosis"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                Not sure what&apos;s wrong? Try Smart Diagnosis
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Browse by Service Category</h2>
            <p className="text-sm text-slate-500 mt-1">
              Choose a category to discover verified local professionals near your location.
            </p>
          </div>
          <Link
            to="/services"
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
          >
            All Services <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const Icon = ICON_MAP[cat.icon_name] || Wrench
            return (
              <Link
                key={cat.id}
                to={`/providers?category_id=${cat.id}`}
                className="group bg-white rounded-2xl border border-slate-200 p-5 hover:border-blue-400 hover:shadow-md transition-all"
              >
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-3.5 font-bold text-slate-900 text-sm sm:text-base">{cat.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{cat.description}</p>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Featured Providers */}
      <section className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Top-Rated Verified Professionals</h2>
              <p className="text-sm text-slate-500 mt-1">
                Highest rated service providers approved by FixNear administrators.
              </p>
            </div>
            <Link
              to="/providers"
              className="text-sm font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading top providers..." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProviders.map((prov) => (
                <ProviderCard key={prov.id} provider={prov} showSave={false} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl font-bold text-slate-900">How FixNear Works</h2>
          <p className="text-sm text-slate-500 mt-1.5">
            From finding a verified technician nearby to job completion and review.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              icon: MapPin,
              title: 'Search Nearby Experts',
              desc: 'Use browser geolocation or pick your city to view verified providers within coverage radius on an interactive map.',
            },
            {
              step: '02',
              icon: Clock,
              title: 'Pick an Available Slot',
              desc: 'Check real-time working days and open hourly slots, describe your issue, and confirm your booking.',
            },
            {
              step: '03',
              icon: Star,
              title: 'Track, Pay & Review',
              desc: 'Track live booking status from Accepted to Completed, pay via demo online or cash, and rate your experience.',
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div key={item.step} className="bg-white rounded-2xl border border-slate-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-2xl font-extrabold text-slate-200">{item.step}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-base">{item.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-blue-600 rounded-3xl p-8 sm:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-6 shadow-lg shadow-blue-200">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold">Are you a skilled technician?</h2>
            <p className="text-blue-100 mt-2 max-w-xl text-sm sm:text-base">
              Register as a FixNear Service Provider, upload your trade credentials for admin
              verification, and start receiving local job requests.
            </p>
          </div>
          <Link
            to="/register?role=provider"
            className="px-6 py-3.5 rounded-xl bg-white text-blue-700 font-bold text-sm hover:bg-blue-50 transition-colors shrink-0"
          >
            Become a Provider
          </Link>
        </div>
      </section>
    </div>
  )
}
