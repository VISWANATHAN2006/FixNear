import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { WEEKDAYS } from '../../utils/constants'
import { useToast } from '../../context/ToastContext'
import { LoadingSpinner } from '../../components/CommonUI'

export default function ProviderAvailability() {
  const { showToast } = useToast()
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api
      .get('/api/providers/me/availability')
      .then(({ data }) => {
        const byDay = new Map((data || []).map((s) => [s.day_of_week, s]))
        const fullWeek = WEEKDAYS.map((_, idx) => {
          const existing = byDay.get(idx)
          return existing
            ? {
                day_of_week: idx,
                start_time: String(existing.start_time).slice(0, 5),
                end_time: String(existing.end_time).slice(0, 5),
                slot_duration_minutes: existing.slot_duration_minutes,
                is_available: existing.is_available,
              }
            : {
                day_of_week: idx,
                start_time: '09:00',
                end_time: '18:00',
                slot_duration_minutes: 60,
                is_available: idx < 6,
              }
        })
        setSlots(fullWeek)
      })
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const updateDay = (idx, field, val) => {
    setSlots((prev) => prev.map((s) => (s.day_of_week === idx ? { ...s, [field]: val } : s)))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = slots.map((s) => ({
        ...s,
        start_time: `${s.start_time}:00`,
        end_time: `${s.end_time}:00`,
        slot_duration_minutes: Number(s.slot_duration_minutes),
      }))
      await api.put('/api/providers/me/availability', payload)
      showToast('Weekly availability saved!', 'success')
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading schedule..." />

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Availability &amp; Time Slots</h1>
        <p className="text-sm text-slate-500">Set your working days, hours, and booking slot duration.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {slots.map((s) => (
          <div
            key={s.day_of_week}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <label className="inline-flex items-center gap-3 w-36 cursor-pointer">
              <input
                type="checkbox"
                checked={s.is_available}
                onChange={(e) => updateDay(s.day_of_week, 'is_available', e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span className="font-semibold text-sm text-slate-900">
                {WEEKDAYS[s.day_of_week]}
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="time"
                disabled={!s.is_available}
                value={s.start_time}
                onChange={(e) => updateDay(s.day_of_week, 'start_time', e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 disabled:opacity-40"
              />
              <span className="text-slate-400">to</span>
              <input
                type="time"
                disabled={!s.is_available}
                value={s.end_time}
                onChange={(e) => updateDay(s.day_of_week, 'end_time', e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 disabled:opacity-40"
              />
              <select
                disabled={!s.is_available}
                value={s.slot_duration_minutes}
                onChange={(e) => updateDay(s.day_of_week, 'slot_duration_minutes', e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 bg-white disabled:opacity-40"
              >
                <option value={30}>30 min slots</option>
                <option value={45}>45 min slots</option>
                <option value={60}>60 min slots</option>
                <option value={90}>90 min slots</option>
                <option value={120}>120 min slots</option>
              </select>
            </div>
          </div>
        ))}

        <div className="p-4 bg-slate-50 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Schedule'}
          </button>
        </div>
      </form>
    </div>
  )
}
