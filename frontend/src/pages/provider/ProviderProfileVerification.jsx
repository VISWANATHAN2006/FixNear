import { useEffect, useState } from 'react'
import { Camera, Crosshair, FileText, Save, Upload } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { formatDate } from '../../utils/constants'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import { LoadingSpinner } from '../../components/CommonUI'

export default function ProviderProfileVerification() {
  const { refreshUser } = useAuth()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState(null)
  const [docs, setDocs] = useState([])
  const [docType, setDocType] = useState('id_proof')
  const [docName, setDocName] = useState('')
  const [docFile, setDocFile] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const [pRes, dRes] = await Promise.all([
        api.get('/api/providers/me/profile'),
        api.get('/api/providers/me/documents'),
      ])
      setProfile({
        ...pRes.data,
        bio: pRes.data.bio || '',
        phone: pRes.data.phone || '',
        base_city: pRes.data.base_city || '',
        base_state: pRes.data.base_state || '',
        address_line: pRes.data.address_line || '',
        latitude: pRes.data.latitude ?? '',
        longitude: pRes.data.longitude ?? '',
      })
      setDocs(dRes.data || [])
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/api/providers/me/profile', {
        full_name: profile.full_name,
        phone: profile.phone,
        business_name: profile.business_name,
        bio: profile.bio,
        experience_years: Number(profile.experience_years),
        base_city: profile.base_city,
        base_state: profile.base_state,
        address_line: profile.address_line,
        coverage_radius_km: Number(profile.coverage_radius_km),
        latitude: profile.latitude !== '' ? Number(profile.latitude) : null,
        longitude: profile.longitude !== '' ? Number(profile.longitude) : null,
        is_available: profile.is_available,
      })
      await refreshUser()
      showToast('Provider profile saved!', 'success')
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    try {
      const { data } = await api.post('/api/providers/me/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setProfile((p) => ({ ...p, avatar_url: data.avatar_url }))
      await refreshUser()
      showToast('Photo uploaded!', 'success')
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const handleDocUpload = async (e) => {
    e.preventDefault()
    if (!docFile) {
      showToast('Please choose a file to upload.', 'error')
      return
    }
    const fd = new FormData()
    fd.append('document_type', docType)
    fd.append('document_name', docName)
    fd.append('file', docFile)
    try {
      await api.post('/api/providers/me/documents', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      showToast('Verification document uploaded!', 'success')
      setDocName('')
      setDocFile(null)
      load()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  if (loading || !profile) return <LoadingSpinner label="Loading provider profile..." />

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Profile &amp; Verification</h1>
          <p className="text-sm text-slate-500">Update business info, coverage area, and trade documents.</p>
        </div>
        <StatusBadge status={profile.verification_status} />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt={profile.business_name} className="w-16 h-16 rounded-2xl object-cover border" />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white text-xl font-bold flex items-center justify-center">
              {profile.business_name?.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold cursor-pointer">
              <Camera className="w-4 h-4" /> Upload Photo
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
            </label>
          </div>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={profile.is_available}
            onChange={(e) => setProfile({ ...profile, is_available: e.target.checked })}
            className="rounded border-slate-300 text-blue-600 w-4 h-4"
          />
          Accepting New Bookings
        </label>
      </div>

      <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              required
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
            <input
              required
              value={profile.business_name}
              onChange={(e) => setProfile({ ...profile, business_name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Bio / Specialties</label>
          <textarea
            rows={3}
            value={profile.bio}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Experience (Yrs)</label>
            <input
              type="number"
              min="0"
              value={profile.experience_years}
              onChange={(e) => setProfile({ ...profile, experience_years: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Base City</label>
            <input
              value={profile.base_city}
              onChange={(e) => setProfile({ ...profile, base_city: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Coverage (km)</label>
            <input
              type="number"
              min="1"
              max="200"
              value={profile.coverage_radius_km}
              onChange={(e) => setProfile({ ...profile, coverage_radius_km: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            step="any"
            value={profile.latitude}
            onChange={(e) => setProfile({ ...profile, latitude: e.target.value })}
            placeholder="Latitude"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs w-36"
          />
          <input
            type="number"
            step="any"
            value={profile.longitude}
            onChange={(e) => setProfile({ ...profile, longitude: e.target.value })}
            placeholder="Longitude"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs w-36"
          />
          <button
            type="button"
            onClick={() =>
              navigator.geolocation?.getCurrentPosition((pos) =>
                setProfile((p) => ({
                  ...p,
                  latitude: Number(pos.coords.latitude.toFixed(5)),
                  longitude: Number(pos.coords.longitude.toFixed(5)),
                }))
              )
            }
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold"
          >
            <Crosshair className="w-3.5 h-3.5" /> Detect GPS
          </button>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      {/* Verification Documents */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <h2 className="font-bold text-slate-900 text-lg">Verification Documents</h2>

        <form onSubmit={handleDocUpload} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              <option value="id_proof">Government ID</option>
              <option value="license">Trade License</option>
              <option value="certificate">Skill Certificate</option>
              <option value="address_proof">Address Proof</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title</label>
            <input
              required
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="e.g. Wireman License"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">File (PDF/Image)</label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
          >
            <Upload className="w-4 h-4" /> Upload Doc
          </button>
        </form>

        <div className="divide-y divide-slate-100">
          {docs.map((d) => (
            <div key={d.id} className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="font-semibold text-sm text-slate-900">{d.document_name}</p>
                  <p className="text-xs text-slate-500">
                    {d.document_type} • Uploaded {formatDate(d.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={d.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  View File
                </a>
                <StatusBadge status={d.status} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
