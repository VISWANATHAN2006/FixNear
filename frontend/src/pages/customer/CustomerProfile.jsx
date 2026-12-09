import { useEffect, useState } from 'react'
import { Camera, Crosshair, Save, Lock } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { LoadingSpinner } from '../../components/CommonUI'

export default function CustomerProfile() {
  const { refreshUser } = useAuth()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState({
    full_name: '',
    email: '',
    phone: '',
    address_line: '',
    city: '',
    state: '',
    postal_code: '',
    latitude: '',
    longitude: '',
    avatar_url: '',
  })
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '' })

  useEffect(() => {
    api
      .get('/api/customers/profile')
      .then(({ data }) =>
        setProfile({
          ...data,
          phone: data.phone || '',
          address_line: data.address_line || '',
          city: data.city || '',
          state: data.state || '',
          postal_code: data.postal_code || '',
          latitude: data.latitude ?? '',
          longitude: data.longitude ?? '',
        })
      )
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/api/customers/profile', {
        full_name: profile.full_name,
        phone: profile.phone,
        address_line: profile.address_line,
        city: profile.city,
        state: profile.state,
        postal_code: profile.postal_code,
        latitude: profile.latitude !== '' ? Number(profile.latitude) : null,
        longitude: profile.longitude !== '' ? Number(profile.longitude) : null,
      })
      await refreshUser()
      showToast('Profile updated!', 'success')
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    try {
      const { data } = await api.post('/api/customers/profile/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setProfile((p) => ({ ...p, avatar_url: data.avatar_url }))
      await refreshUser()
      showToast('Profile photo updated!', 'success')
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const handleDetectGPS = () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        setProfile((p) => ({
          ...p,
          latitude: Number(pos.coords.latitude.toFixed(5)),
          longitude: Number(pos.coords.longitude.toFixed(5)),
        }))
        showToast('Coordinates updated. Click Save Profile to persist.', 'info')
      },
      () => showToast('Location permission denied.', 'error')
    )
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    try {
      await api.post('/api/auth/change-password', pwForm)
      showToast('Password updated!', 'success')
      setPwForm({ current_password: '', new_password: '' })
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  if (loading) return <LoadingSpinner label="Loading profile..." />

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Profile Settings</h1>
        <p className="text-sm text-slate-500">Manage your personal info, photo, and default address.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center gap-5">
        {profile.avatar_url ? (
          <img
            src={profile.avatar_url}
            alt={profile.full_name}
            className="w-18 h-18 rounded-2xl object-cover border border-slate-200"
          />
        ) : (
          <div className="w-18 h-18 rounded-2xl bg-blue-600 text-white text-xl font-bold flex items-center justify-center">
            {profile.full_name?.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer">
            <Camera className="w-4 h-4" /> Upload Profile Photo
            <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
          </label>
          <p className="text-xs text-slate-400 mt-1.5">JPG, PNG, or WEBP up to 5 MB</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              required
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Address Line</label>
          <input
            value={profile.address_line}
            onChange={(e) => setProfile({ ...profile, address_line: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
            <input
              value={profile.city}
              onChange={(e) => setProfile({ ...profile, city: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
            <input
              value={profile.state}
              onChange={(e) => setProfile({ ...profile, state: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Postal Code</label>
            <input
              value={profile.postal_code}
              onChange={(e) => setProfile({ ...profile, postal_code: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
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
            onClick={handleDetectGPS}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold"
          >
            <Crosshair className="w-3.5 h-3.5" /> Use GPS
          </button>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      <form onSubmit={handlePasswordChange} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-bold text-slate-900 flex items-center gap-2">
          <Lock className="w-4 h-4 text-blue-600" /> Change Password
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            value={pwForm.current_password}
            onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
            placeholder="Current password"
            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            value={pwForm.new_password}
            onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
            placeholder="New password (min 6 chars)"
            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
        >
          Update Password
        </button>
      </form>
    </div>
  )
}
