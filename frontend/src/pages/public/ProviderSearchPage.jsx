import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search,
  MapPin,
  Crosshair,
  SlidersHorizontal,
  Map as MapIcon,
  LayoutGrid,
  Wrench,
} from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { CITY_PRESETS } from '../../utils/constants'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import ProviderCard from '../../components/ProviderCard'
import ProviderMap from '../../components/ProviderMap'
import { EmptyState, LoadingSpinner } from '../../components/CommonUI'

export default function ProviderSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user, isAuthenticated } = useAuth()
  const { showToast } = useToast()

  const [categories, setCategories] = useState([])
  const [providers, setProviders] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState('split') // list | map | split

  const [q, setQ] = useState(searchParams.get('q') || '')
  const [categoryId, setCategoryId] = useState(searchParams.get('category_id') || '')
  const [city, setCity] = useState(searchParams.get('city') || '')
  const [userLoc, setUserLoc] = useState(null) // { lat, lng, label }
  const [maxDistance, setMaxDistance] = useState('25')
  const [maxPrice, setMaxPrice] = useState('')
  const [minRating, setMinRating] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [sortBy, setSortBy] = useState('rating')

  const fetchProviders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (q.trim()) params.set('q', q.trim())
      if (categoryId) params.set('category_id', categoryId)
      if (city.trim() && !userLoc) params.set('city', city.trim())
      if (userLoc) {
        params.set('lat', String(userLoc.lat))
        params.set('lng', String(userLoc.lng))
        if (maxDistance) params.set('max_distance_km', maxDistance)
      }
      if (maxPrice) params.set('max_price', maxPrice)
      if (minRating) params.set('min_rating', minRating)
      if (availableOnly) params.set('available_only', 'true')
      params.set('sort_by', userLoc && sortBy === 'rating' ? 'nearest' : sortBy)
      params.set('page_size', '24')

      const { data } = await api.get(`/api/providers?${params.toString()}`)
      setProviders(data.items || [])
      setTotal(data.total || 0)
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load providers'), 'error')
    } finally {
      setLoading(false)
    }
  }, [q, categoryId, city, userLoc, maxDistance, maxPrice, minRating, availableOnly, sortBy, showToast])

  useEffect(() => {
    api.get('/api/categories').then(({ data }) => setCategories(data || [])).catch(() => {})
  }, [])

  useEffect(() => {
    fetchProviders()
  }, [fetchProviders])

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation is not supported.', 'error')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLoc({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          label: 'Current GPS Location',
        })
        setSortBy('nearest')
        showToast('Location detected! Sorting by nearest providers.', 'success')
      },
      () => {
        showToast('Location permission denied. Select an area preset instead.', 'info')
      }
    )
  }

  const handlePresetChange = (e) => {
    const val = e.target.value
    if (!val) {
      setUserLoc(null)
      return
    }
    const preset = CITY_PRESETS.find((p) => p.label === val)
    if (preset) {
      setUserLoc({ lat: preset.lat, lng: preset.lng, label: preset.label })
      setCity('')
      setSortBy('nearest')
    }
  }

  const handleToggleSave = async (prov) => {
    if (!isAuthenticated || user?.role !== 'customer') {
      showToast('Sign in as a customer to save favorite providers.', 'info')
      return
    }
    try {
      if (prov.is_saved) {
        await api.delete(`/api/customers/saved-providers/${prov.id}`)
        showToast('Removed from saved providers', 'info')
      } else {
        await api.post(`/api/customers/saved-providers/${prov.id}`)
        showToast('Provider saved to favorites!', 'success')
      }
      setProviders((prev) =>
        prev.map((p) => (p.id === prov.id ? { ...p, is_saved: !p.is_saved } : p))
      )
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const resetFilters = () => {
    setQ('')
    setCategoryId('')
    setCity('')
    setUserLoc(null)
    setMaxDistance('25')
    setMaxPrice('')
    setMinRating('')
    setAvailableOnly(false)
    setSortBy('rating')
    setSearchParams({})
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Find Verified Service Providers
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {total} approved {total === 1 ? 'professional' : 'professionals'} found
            {userLoc ? ` near ${userLoc.label}` : ''}.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 self-start">
          {[
            { id: 'list', label: 'List', icon: LayoutGrid },
            { id: 'split', label: 'Split View', icon: SlidersHorizontal },
            { id: 'map', label: 'Map Only', icon: MapIcon },
          ].map((mode) => {
            const Icon = mode.icon
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === mode.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {mode.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Filter Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Name, business, or service..."
              className="w-full text-sm focus:outline-none"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Service Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={userLoc?.label || ''}
              onChange={handlePresetChange}
              className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Area (Geo-match)</option>
              {CITY_PRESETS.map((p) => (
                <option key={p.label} value={p.label}>
                  {p.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleUseMyLocation}
              title="Use Browser Geolocation"
              className="px-3 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <Crosshair className="w-4 h-4" />
              GPS
            </button>
          </div>

          <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-2">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={city}
              onChange={(e) => {
                setCity(e.target.value)
                if (e.target.value) setUserLoc(null)
              }}
              placeholder="Or type city name..."
              className="w-full text-sm focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-center pt-1">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Max Distance ({maxDistance} km)
            </label>
            <input
              type="range"
              min="3"
              max="50"
              value={maxDistance}
              disabled={!userLoc}
              onChange={(e) => setMaxDistance(e.target.value)}
              className="w-full accent-blue-600 disabled:opacity-40"
            />
          </div>

          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max starting ₹"
            className="border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <select
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white focus:outline-none"
          >
            <option value="">Any Rating</option>
            <option value="4.5">4.5★ &amp; above</option>
            <option value="4">4.0★ &amp; above</option>
            <option value="3">3.0★ &amp; above</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-2 text-xs bg-white focus:outline-none"
          >
            <option value="rating">Sort: Highest Rated</option>
            <option value="nearest" disabled={!userLoc}>
              Sort: Nearest First
            </option>
            <option value="price_low">Sort: Price Low to High</option>
            <option value="price_high">Sort: Price High to Low</option>
            <option value="experience">Sort: Most Experienced</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Available Now
          </label>

          <button
            type="button"
            onClick={resetFilters}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Results Area */}
      {loading ? (
        <LoadingSpinner label="Searching nearby verified providers..." />
      ) : providers.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No matching providers found"
          description="Try widening your distance radius, removing price limits, or switching service categories."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Show All Providers
            </button>
          }
        />
      ) : (
        <div
          className={`grid gap-6 ${
            viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
          }`}
        >
          {viewMode !== 'map' && (
            <div
              className={
                viewMode === 'split'
                  ? 'lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-5 content-start'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
              }
            >
              {providers.map((prov) => (
                <ProviderCard
                  key={prov.id}
                  provider={prov}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}

          {viewMode !== 'list' && (
            <div className={viewMode === 'split' ? 'lg:col-span-5 lg:sticky lg:top-20 self-start' : ''}>
              <ProviderMap
                providers={providers}
                userLocation={userLoc}
                radiusKm={userLoc ? Number(maxDistance) : null}
                height={viewMode === 'map' ? '560px' : '540px'}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
