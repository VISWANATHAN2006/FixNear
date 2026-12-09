import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Wrench } from 'lucide-react'
import api, { getErrorMessage } from '../../services/api'
import { formatCurrency } from '../../utils/constants'
import { useToast } from '../../context/ToastContext'
import { ConfirmDialog, EmptyState, LoadingSpinner } from '../../components/CommonUI'

export default function ProviderServices() {
  const { showToast } = useToast()
  const [services, setServices] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const [form, setForm] = useState({
    category_id: '',
    title: '',
    description: '',
    price: '',
    price_unit: 'fixed',
    duration_minutes: 60,
    is_active: true,
  })

  const loadData = async () => {
    setLoading(true)
    try {
      const [svcRes, catRes] = await Promise.all([
        api.get('/api/providers/me/services'),
        api.get('/api/categories'),
      ])
      setServices(svcRes.data || [])
      setCategories(catRes.data || [])
      if (!form.category_id && catRes.data?.length > 0) {
        setForm((f) => ({ ...f, category_id: String(catRes.data[0].id) }))
      }
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const openCreate = () => {
    setEditing(null)
    setForm({
      category_id: categories[0]?.id ? String(categories[0].id) : '',
      title: '',
      description: '',
      price: '',
      price_unit: 'fixed',
      duration_minutes: 60,
      is_active: true,
    })
    setShowForm(true)
  }

  const openEdit = (svc) => {
    setEditing(svc)
    setForm({
      category_id: String(svc.category_id),
      title: svc.title,
      description: svc.description || '',
      price: String(svc.price),
      price_unit: svc.price_unit,
      duration_minutes: svc.duration_minutes,
      is_active: svc.is_active,
    })
    setShowForm(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const payload = {
      ...form,
      category_id: Number(form.category_id),
      price: Number(form.price),
      duration_minutes: Number(form.duration_minutes),
    }
    try {
      if (editing) {
        await api.put(`/api/providers/me/services/${editing.id}`, payload)
        showToast('Service updated!', 'success')
      } else {
        await api.post('/api/providers/me/services', payload)
        showToast('New service added!', 'success')
      }
      setShowForm(false)
      loadData()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  const handleDelete = async () => {
    try {
      const { data } = await api.delete(`/api/providers/me/services/${deleteTarget.id}`)
      showToast(data.message || 'Service removed', 'info')
      setDeleteTarget(null)
      loadData()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Services</h1>
          <p className="text-sm text-slate-500">Define services, pricing, and duration shown to customers.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Service
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your services..." />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No services listed yet"
          description="Add your first service listing so customers can find and book you."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Create First Service
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {services.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">
                    {s.category_name}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      s.is_active ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    {s.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-base mt-2.5">{s.title}</h3>
                <p className="text-sm text-slate-600 mt-1">{s.description}</p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-lg font-extrabold text-slate-900">
                    {formatCurrency(s.price)}
                  </span>
                  <span className="text-xs text-slate-500 ml-1">
                    / {s.price_unit} • {s.duration_minutes}m
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(s)}
                    className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              {editing ? 'Edit Service' : 'Add New Service'}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                required
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Service Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                placeholder="e.g. Split AC Foam-Jet Service"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                <select
                  value={form.price_unit}
                  onChange={(e) => setForm({ ...form, price_unit: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="fixed">Fixed</option>
                  <option value="hourly">Hourly</option>
                  <option value="visit">Visit</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mins</label>
                <input
                  type="number"
                  min="15"
                  max="480"
                  value={form.duration_minutes}
                  onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Service Active
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
              >
                Save Service
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Service?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Remove"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
