import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import ProviderCard from '../../components/ProviderCard'
import { EmptyState, LoadingSpinner } from '../../components/CommonUI'

export default function SavedProvidersPage() {
  const { showToast } = useToast()
  const [providers, setProviders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/api/customers/saved-providers')
      .then(({ data }) => setProviders(data || []))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const handleToggleSave = async (prov) => {
    try {
      await api.delete(`/api/customers/saved-providers/${prov.id}`)
      setProviders((prev) => prev.filter((p) => p.id !== prov.id))
      showToast('Removed from saved providers', 'info')
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Saved Providers</h1>
        <p className="text-sm text-slate-500">Quick access to technicians you trust.</p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading saved providers..." />
      ) : providers.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No saved providers yet"
          description="Tap the heart icon on any provider card while browsing to save them here."
          action={
            <Link
              to="/providers"
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Browse Providers
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {providers.map((prov) => (
            <ProviderCard
              key={prov.id}
              provider={prov}
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      )}
    </div>
  )
}
