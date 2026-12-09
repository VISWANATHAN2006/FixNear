import { Link } from 'react-router-dom'
import { Wrench, ShieldCheck, MapPin, Mail } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <Wrench className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold">FixNear</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Connecting homeowners and drivers with verified nearby electricians, plumbers,
              mechanics, and home technicians.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/providers" className="hover:text-white">Find Providers</Link></li>
              <li><Link to="/services" className="hover:text-white">Browse Services</Link></li>
              <li><Link to="/about" className="hover:text-white">About FixNear</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Support</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">For Users & Pros</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white">Register as Customer</Link></li>
              <li><Link to="/register?role=provider" className="hover:text-white">Join as Service Provider</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Trust & Contact</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                <span>Admin-Verified Professionals</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-400" />
                <span>Haversine Proximity Matching</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-400" />
                <span>support@fixnear.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} FixNear Local Service Booking Platform.</p>
          <p>Built with React, FastAPI, SQLAlchemy &amp; OpenStreetMap.</p>
        </div>
      </div>
    </footer>
  )
}
