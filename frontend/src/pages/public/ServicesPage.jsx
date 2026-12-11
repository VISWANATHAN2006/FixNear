import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Star, MapPin, Clock, ArrowRight, Wrench } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency } from '../../utils/constants'
import { EmptyState, LoadingSpinner } from '../../components/CommonUI'

export default function ServicesPage() {
  const [categories, setCategories] = useState([])
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const fetchServices = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (q.trim()) params.set('q', q.trim())
      if (categoryId) params.set('category_id', categoryId)
      if (maxPrice) params.set('max_price', maxPrice)
      params.set('page_size', '30')
      const { data } = await api.get(`/api/services?${params.toString()}`)
      setServices(data.items || [])
    } catch {
      setServices([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api.get('/api/categories').then(({ data }) => setCategories(data || [])).catch(() => {})
    fetchServices()
  }, [])

  const handleFilter = (e) => {
    e.preventDefault()
    fetchServices()
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Service Catalog</h1>
        <p className="text-sm text-slate-500 mt-1">
          Transparent pricing across all verified FixNear service listings.
        </p>
      </div>

      <form
        onSubmit={handleFilter}
        className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search service title..."
            className="w-full text-sm focus:outline-none"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <input
          type="number"
          min="0"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="Max price (INR)"
          className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
        >
          Apply Filters
        </button>
      </form>

      {loading ? (
        <LoadingSpinner label="Loading service catalog..." />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No services match your filters"
          description="Try clearing your price ceiling or selecting a different category."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:border-blue-300 hover:shadow-sm transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">
                    {svc.category_name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {Number(svc.provider_rating || 0).toFixed(1)}
                  </span>
                </div>
                <h3 className="mt-3 font-bold text-slate-900 text-base">{svc.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">{svc.description}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                  <p className="font-semibold text-slate-700">{svc.provider_business_name}</p>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-600" />
                      {svc.provider_city || 'Perambalur'}
                      {svc.provider_state ? `, ${svc.provider_state}` : ', Tamil Nadu'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {svc.duration_minutes} mins
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-lg font-extrabold text-slate-900">
                    {formatCurrency(svc.price)}
                  </span>
                  <span className="text-xs text-slate-500 ml-1">/ {svc.price_unit}</span>
                </div>
                <Link
                  to={`/providers/${svc.provider_id}?service=${svc.id}`}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  Book Now <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
