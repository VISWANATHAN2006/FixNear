import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { UserPlus, Briefcase, Crosshair } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { getErrorMessage } from '../../services/api'

export default function RegisterPage() {
  const [searchParams] = useSearchParams()
  const [roleTab, setRoleTab] = useState(
    searchParams.get('role') === 'provider' ? 'provider' : 'customer'
  )
  const { registerCustomer, registerProvider } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      base_city: 'Perambalur',
      city: 'Perambalur',
      base_state: 'Tamil Nadu',
      coverage_radius_km: 15,
      experience_years: 2,
    },
  })

  const detectLocation = () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation unavailable', 'error')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setValue('latitude', Number(pos.coords.latitude.toFixed(5)))
        setValue('longitude', Number(pos.coords.longitude.toFixed(5)))
        showToast('Coordinates detected!', 'success')
      },
      () => showToast('Permission denied. You can enter coordinates later.', 'info')
    )
  }

  const onSubmit = async (values) => {
    setSubmitting(true)
    try {
      if (roleTab === 'customer') {
        await registerCustomer({
          full_name: values.full_name,
          email: values.email,
          password: values.password,
          phone: values.phone,
          city: values.city,
          address_line: values.address_line,
          latitude: values.latitude ? Number(values.latitude) : null,
          longitude: values.longitude ? Number(values.longitude) : null,
        })
        showToast('Customer account created!', 'success')
        navigate('/customer/dashboard')
      } else {
        await registerProvider({
          full_name: values.full_name,
          email: values.email,
          password: values.password,
          phone: values.phone,
          business_name: values.business_name,
          bio: values.bio,
          experience_years: Number(values.experience_years || 0),
          base_city: values.base_city,
          base_state: 'Tamil Nadu',
          address_line: values.address_line,
          coverage_radius_km: Number(values.coverage_radius_km || 15),
          latitude: values.latitude ? Number(values.latitude) : 11.2342,
          longitude: values.longitude ? Number(values.longitude) : 78.8807,
        })
        showToast('Provider account created! Upload verification docs to get approved.', 'success')
        navigate('/provider/profile')
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Registration failed'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-7 sm:p-9">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900">Create Your FixNear Account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Join as a customer looking for services or a verified professional
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 mb-6">
          <button
            type="button"
            onClick={() => setRoleTab('customer')}
            className={`py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              roleTab === 'customer'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Customer
          </button>
          <button
            type="button"
            onClick={() => setRoleTab('provider')}
            className={`py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              roleTab === 'provider'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-4 h-4" /> Service Provider
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                {...register('full_name', { required: 'Full name is required', minLength: 2 })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                placeholder="John Doe"
              />
              {errors.full_name && (
                <p className="text-xs text-rose-600 mt-1">{errors.full_name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                {...register('phone', { required: roleTab === 'provider' ? 'Phone is required' : false })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                placeholder="+91-9800000000"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                {...register('email', { required: 'Email is required' })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                {...register('password', { required: 'Password is required', minLength: 6 })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                placeholder="Min 6 characters"
              />
            </div>
          </div>

          {roleTab === 'provider' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business / Trade Name
                </label>
                <input
                  {...register('business_name', { required: 'Business name is required' })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  placeholder="e.g. SparkCare Electricals"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Short Bio &amp; Specialties
                </label>
                <textarea
                  rows={2}
                  {...register('bio')}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  placeholder="Describe your trade certifications and experience..."
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Experience (Yrs)
                  </label>
                  <input
                    type="number"
                    min="0"
                    {...register('experience_years')}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    {...register('base_city', { required: true })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Radius (km)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    {...register('coverage_radius_km')}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          {roleTab === 'customer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  {...register('city')}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                <input
                  {...register('address_line')}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  placeholder="Street / Apartment"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="grid grid-cols-2 gap-2 flex-1">
              <input
                type="number"
                step="any"
                {...register('latitude')}
                placeholder="Latitude (optional)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="any"
                {...register('longitude')}
                placeholder="Longitude (optional)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={detectLocation}
              className="px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <Crosshair className="w-3.5 h-3.5" /> Detect GPS
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Creating Account...'
              : roleTab === 'provider'
              ? 'Register as Provider'
              : 'Create Customer Account'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-blue-600 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}
