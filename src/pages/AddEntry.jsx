import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Clock, Calendar, DollarSign, Briefcase, FileText, Check, ChevronLeft, Zap } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useApp } from '../App.jsx'
import { createEntry, updateEntry, formatCurrency, formatHours } from '../utils/store.js'

export default function AddEntry() {
  const { data, save } = useApp()
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const currency = data.settings?.currency || 'USD'
  const defaultRate = data.rates?.find(r => r.isDefault) || data.rates?.[0] || { rate: 25, id: '1' }

  const now = new Date()
  const todayStr = format(now, 'yyyy-MM-dd')
  const startDefault = format(new Date(now.getTime() - 3600000), 'HH:mm')
  const endDefault = format(now, 'HH:mm')

  const [form, setForm] = useState({
    date: todayStr,
    startTime: startDefault,
    endTime: endDefault,
    hourlyRateId: defaultRate.id,
    customRate: '',
    useCustomRate: false,
    project: '',
    notes: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  // Load entry for edit
  useEffect(() => {
    if (isEdit) {
      const entry = data.entries.find(e => e.id === id)
      if (!entry) { navigate('/'); return }
      setForm({
        date: format(new Date(entry.date), 'yyyy-MM-dd'),
        startTime: entry.startTime ? format(new Date(entry.startTime), 'HH:mm') : '',
        endTime: entry.endTime ? format(new Date(entry.endTime), 'HH:mm') : '',
        hourlyRateId: defaultRate.id,
        customRate: String(entry.hourlyRate),
        useCustomRate: true,
        project: entry.project || '',
        notes: entry.notes || '',
      })
    }
  }, [id])

  const setNow = (field) => {
    setForm(f => ({ ...f, [field]: format(new Date(), 'HH:mm') }))
  }

  // Compute hours & earnings
  const computedHours = (() => {
    if (!form.startTime || !form.endTime) return 0
    const [sh, sm] = form.startTime.split(':').map(Number)
    const [eh, em] = form.endTime.split(':').map(Number)
    const mins = (eh * 60 + em) - (sh * 60 + sm)
    return Math.max(0, mins / 60)
  })()

  const activeRate = form.useCustomRate
    ? Number(form.customRate) || 0
    : (data.rates?.find(r => r.id === form.hourlyRateId)?.rate || defaultRate.rate)

  const computedEarnings = computedHours * activeRate

  const validate = () => {
    const e = {}
    if (!form.date) e.date = 'Date required'
    if (!form.startTime) e.startTime = 'Start time required'
    if (!form.endTime) e.endTime = 'End time required'
    if (computedHours <= 0) e.endTime = 'End must be after start'
    if (activeRate <= 0) e.rate = 'Rate must be > 0'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)

    try {
      const dateObj = new Date(form.date + 'T00:00:00')
      const [sh, sm] = form.startTime.split(':').map(Number)
      const [eh, em] = form.endTime.split(':').map(Number)
      const startMs = new Date(form.date + `T${form.startTime}:00`).getTime()
      const endMs = new Date(form.date + `T${form.endTime}:00`).getTime()

      const entryData = {
        date: dateObj.getTime(),
        startTime: startMs,
        endTime: endMs,
        hoursWorked: computedHours,
        hourlyRate: activeRate,
        earnings: computedEarnings,
        project: form.project.trim(),
        notes: form.notes.trim(),
        currency,
      }

      let updated
      if (isEdit) {
        updated = updateEntry(id, entryData, data)
        toast.success('Session updated!')
      } else {
        const result = createEntry(entryData, data)
        updated = result.data
        toast.success('Session logged!')
      }
      save(updated)
      navigate('/')
    } finally {
      setSaving(false)
    }
  }

  const rateOptions = data.rates || []

  return (
    <div className="p-4 lg:p-8 max-w-2xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8 animate-fade-up">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-[var(--bg-card)] text-[var(--text-muted)] transition-colors">
          <ChevronLeft size={20} />
        </button>
        <div>
          <h1 className="font-display font-black text-2xl text-[var(--text-primary)] tracking-tight">
            {isEdit ? 'Edit Session' : 'Log Time'}
          </h1>
          <p className="text-[var(--text-muted)] text-sm mt-0.5">
            {isEdit ? 'Update your work session' : 'Record a new work session'}
          </p>
        </div>
      </div>

      {/* Live Preview Card */}
      {computedHours > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-gradient-to-br from-emerald-500/10 to-blue-500/10 border border-emerald-500/20 animate-scale-in">
          <div className="flex items-center gap-2 mb-2">
            <Zap size={14} className="text-emerald-400" />
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Live Preview</span>
          </div>
          <div className="flex items-end gap-6">
            <div>
              <div className="text-3xl font-display font-black text-[var(--text-primary)] tracking-tight">
                {formatCurrency(computedEarnings, currency)}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">Earnings this session</div>
            </div>
            <div className="text-right ml-auto">
              <div className="font-mono font-bold text-lg text-[var(--text-secondary)]">{formatHours(computedHours)}</div>
              <div className="text-xs text-[var(--text-muted)]">@ {formatCurrency(activeRate, currency)}/hr</div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Date */}
        <div className="animate-fade-up" style={{ animationDelay: '100ms', opacity: 0 }}>
          <label className="label">
            <Calendar size={11} className="inline mr-1.5 mb-0.5" />Work Date
          </label>
          <input type="date" className="input" value={form.date}
            onChange={e => setForm(f => ({ ...f, date: e.target.value }))} max={todayStr} />
          {errors.date && <p className="text-rose-400 text-xs mt-1">{errors.date}</p>}
        </div>

        {/* Time row */}
        <div className="grid grid-cols-2 gap-4 animate-fade-up" style={{ animationDelay: '150ms', opacity: 0 }}>
          <div>
            <label className="label"><Clock size={11} className="inline mr-1.5 mb-0.5" />Start Time</label>
            <div className="flex gap-2">
              <input type="time" className="input" value={form.startTime}
                onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} />
              <button type="button" onClick={() => setNow('startTime')}
                className="btn-ghost px-3 text-xs flex-shrink-0">Now</button>
            </div>
            {errors.startTime && <p className="text-rose-400 text-xs mt-1">{errors.startTime}</p>}
          </div>
          <div>
            <label className="label"><Clock size={11} className="inline mr-1.5 mb-0.5" />End Time</label>
            <div className="flex gap-2">
              <input type="time" className="input" value={form.endTime}
                onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} />
              <button type="button" onClick={() => setNow('endTime')}
                className="btn-ghost px-3 text-xs flex-shrink-0">Now</button>
            </div>
            {errors.endTime && <p className="text-rose-400 text-xs mt-1">{errors.endTime}</p>}
          </div>
        </div>

        {/* Rate */}
        <div className="animate-fade-up" style={{ animationDelay: '200ms', opacity: 0 }}>
          <label className="label"><DollarSign size={11} className="inline mr-1.5 mb-0.5" />Hourly Rate</label>
          <div className="space-y-3">
            {/* Rate chips */}
            <div className="flex flex-wrap gap-2">
              {rateOptions.map(rate => (
                <button
                  key={rate.id}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, hourlyRateId: rate.id, useCustomRate: false }))}
                  className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all border ${
                    !form.useCustomRate && form.hourlyRateId === rate.id
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                      : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {rate.name} · {formatCurrency(rate.rate, currency)}/hr
                  {rate.isDefault && <span className="ml-1.5 opacity-50 text-[10px]">default</span>}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setForm(f => ({ ...f, useCustomRate: true }))}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all border ${
                  form.useCustomRate
                    ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                    : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                Custom
              </button>
            </div>
            {form.useCustomRate && (
              <div className="flex items-center gap-2">
                <span className="text-[var(--text-muted)] font-mono">{data.settings?.currencySymbol || '$'}</span>
                <input type="number" min="0" step="0.5" className="input" placeholder="Enter rate"
                  value={form.customRate} onChange={e => setForm(f => ({ ...f, customRate: e.target.value }))} />
                <span className="text-[var(--text-muted)] text-sm whitespace-nowrap">/hr</span>
              </div>
            )}
          </div>
          {errors.rate && <p className="text-rose-400 text-xs mt-1">{errors.rate}</p>}
        </div>

        {/* Project */}
        <div className="animate-fade-up" style={{ animationDelay: '250ms', opacity: 0 }}>
          <label className="label"><Briefcase size={11} className="inline mr-1.5 mb-0.5" />Project / Client <span className="normal-case font-normal opacity-60">(optional)</span></label>
          <input type="text" className="input" placeholder="e.g. Client A, Website Redesign"
            value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))} />
          {/* Suggestions */}
          {form.project && (
            <div className="mt-1 flex flex-wrap gap-1">
              {[...new Set(data.entries.map(e => e.project).filter(p => p && p.toLowerCase().includes(form.project.toLowerCase()) && p !== form.project))].slice(0, 5).map(p => (
                <button key={p} type="button" onClick={() => setForm(f => ({ ...f, project: p }))}
                  className="text-xs px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="animate-fade-up" style={{ animationDelay: '300ms', opacity: 0 }}>
          <label className="label"><FileText size={11} className="inline mr-1.5 mb-0.5" />Notes <span className="normal-case font-normal opacity-60">(optional)</span></label>
          <textarea className="input resize-none" rows={3} placeholder="What did you work on?"
            value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2 animate-fade-up" style={{ animationDelay: '350ms', opacity: 0 }}>
          <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center py-3 text-base">
            {saving ? (
              <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving…</span>
            ) : (
              <><Check size={18} /> {isEdit ? 'Update Session' : 'Save Session'}</>
            )}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="btn-ghost px-5 py-3">
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
