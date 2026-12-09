import { ShieldCheck, MapPin, CalendarCheck, Award } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="text-center space-y-4">
        <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider">
          About FixNear
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
          Making local home &amp; vehicle services reliable and transparent.
        </h1>
        <p className="text-slate-600 max-w-2xl mx-auto text-base leading-relaxed">
          FixNear is a full-stack local service booking platform engineered to connect customers
          with admin-verified tradespeople using accurate proximity matching, live slot validation,
          and transparent reviews.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            icon: ShieldCheck,
            title: 'Admin-Verified Providers',
            desc: 'Every service professional submits identity and trade documents for manual administrator approval before appearing in public search results.',
          },
          {
            icon: MapPin,
            title: 'Haversine Geo-Matching',
            desc: 'Our backend calculates great-circle distances between your selected area and provider service hubs, keeping customer coordinates private.',
          },
          {
            icon: CalendarCheck,
            title: 'Conflict-Free Scheduling',
            desc: 'Real-time slot checking against provider weekly availability and existing bookings prevents double-booked appointments.',
          },
          {
            icon: Award,
            title: 'Verified Review System',
            desc: 'Reviews can only be submitted once a booking reaches Completed status, ensuring authentic feedback and accurate provider ratings.',
          },
        ].map((item) => {
          const Icon = item.icon
          return (
            <div key={item.title} className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-bold text-slate-900 text-lg">{item.title}</h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
            </div>
          )
        })}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Ready to try FixNear?</h3>
          <p className="text-sm text-slate-600 mt-1">
            Browse verified service providers near you or join as a technician.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/providers"
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            Find Providers
          </Link>
          <Link
            to="/register"
            className="px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>
  )
}
