import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogIn, KeyRound, Mail, Lock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import api, { getErrorMessage } from '../../services/api'

export default function LoginPage() {
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [demoTokenInfo, setDemoTokenInfo] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const user = await login(email, password)
      showToast(`Welcome back, ${user.full_name}!`, 'success')
      if (user.role === 'admin') navigate('/admin/dashboard')
      else if (user.role === 'provider') navigate('/provider/dashboard')
      else navigate('/customer/dashboard')
    } catch (err) {
      showToast(getErrorMessage(err, 'Invalid credentials'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    try {
      const { data } = await api.post('/api/auth/forgot-password', { email: forgotEmail })
      showToast(data.message, 'info')
      if (data.demo_reset_token) {
        setDemoTokenInfo(data.demo_reset_token)
        setResetToken(data.demo_reset_token)
      }
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const handleResetSubmit = async (e) => {
    e.preventDefault()
    try {
      const { data } = await api.post('/api/auth/reset-password', {
        token: resetToken,
        new_password: newPassword,
      })
      showToast(data.message, 'success')
      setShowForgot(false)
      setDemoTokenInfo('')
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const fillDemo = (role) => {
    if (role === 'customer') {
      setEmail('customer1@fixnear.com')
      setPassword('Customer@1234')
    } else if (role === 'provider') {
      setEmail('provider1@fixnear.com')
      setPassword('Provider@1234')
    } else {
      setEmail('admin@fixnear.com')
      setPassword('Admin@1234')
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-7 sm:p-9">
        {!showForgot ? (
          <>
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                <LogIn className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900">Sign In to FixNear</h1>
              <p className="text-sm text-slate-500 mt-1">
                Access your customer, provider, or admin dashboard
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@fixnear.com"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => setShowForgot(true)}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors disabled:opacity-60"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            {/* Quick Dev Credentials Helper */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 text-center mb-2.5">
                Quick Fill Demo Accounts
              </p>
              <div className="grid grid-cols-3 gap-2">
                {['customer', 'provider', 'admin'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => fillDemo(r)}
                    className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-semibold capitalize transition-colors"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-center text-sm text-slate-500 mt-6">
              New to FixNear?{' '}
              <Link to="/register" className="font-semibold text-blue-600 hover:underline">
                Create an account
              </Link>
            </p>
          </>
        ) : (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                <KeyRound className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Reset Password</h2>
              <p className="text-xs text-slate-500 mt-1">
                Request a reset token and set a new password
              </p>
            </div>

            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="Enter registered email"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Send Reset Token
              </button>
            </form>

            {demoTokenInfo && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800 break-all">
                Dev Reset Token: <span className="font-mono font-bold">{demoTokenInfo}</span>
              </div>
            )}

            <form onSubmit={handleResetSubmit} className="space-y-3 pt-3 border-t border-slate-100">
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste reset token"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 chars)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
              >
                Reset Password
              </button>
            </form>

            <button
              type="button"
              onClick={() => setShowForgot(false)}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 pt-2"
            >
              Back to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
