import React, { useState } from 'react'
import { toast } from 'react-hot-toast'
import { Plus, Trash2, Check, Edit2, Star, UploadCloud, DownloadCloud,
         RefreshCw, LogIn, LogOut, Info, Palette } from 'lucide-react'
import { useApp } from '../App.jsx'
import {
  updateSettings, createRate, updateRate, deleteRate,
  setDefaultRate, CURRENCIES, formatCurrency
} from '../utils/store.js'

const RATE_COLORS = ['#10b981','#3b82f6','#f59e0b','#8b5cf6','#f43f5e','#06b6d4','#84cc16','#f97316']

function RateModal({ rate, onSave, onClose, currency }) {
  const [form, setForm] = useState({
    name: rate?.name || '',
    rate: rate?.rate?.toString() || '',
    color: rate?.color || RATE_COLORS[0],
    isDefault: rate?.isDefault || false,
  })

  const handleSave = () => {
    if (!form.name.trim()) { toast.error('Name required'); return }
    if (!form.rate || Number(form.rate) <= 0) { toast.error('Rate must be > 0'); return }
    onSave({ ...form, rate: Number(form.rate) })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-strong rounded-2xl p-6 w-full max-w-md modal-enter">
        <h3 className="font-display font-bold text-xl text-[var(--text-primary)] mb-5">
          {rate ? 'Edit Rate' : 'Add Rate'}
        </h3>
        <div className="space-y-4">
          <div>
            <label className="label">Name / Project</label>
            <input className="input" placeholder="e.g. Default, Client A" value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus />
          </div>
          <div>
            <label className="label">Hourly Rate</label>
            <div className="flex items-center gap-2">
              <span className="text-[var(--text-muted)] font-mono">{CURRENCIES.find(c => c.code === currency)?.symbol || '$'}</span>
              <input type="number" min="0.5" step="0.5" className="input" placeholder="25.00"
                value={form.rate} onChange={e => setForm(f => ({ ...f, rate: e.target.value }))} />
              <span className="text-[var(--text-muted)] text-sm">/hr</span>
            </div>
          </div>
          <div>
            <label className="label">Color</label>
            <div className="flex gap-2 flex-wrap">
              {RATE_COLORS.map(c => (
                <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                  className="w-8 h-8 rounded-lg transition-all hover:scale-110"
                  style={{ background: c, outline: form.color === c ? `3px solid ${c}` : 'none', outlineOffset: '2px' }}>
                  {form.color === c && <Check size={14} className="m-auto text-white" />}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <div onClick={() => setForm(f => ({ ...f, isDefault: !f.isDefault }))}
              className={`w-10 h-6 rounded-full transition-all ${form.isDefault ? 'bg-emerald-500' : 'bg-[var(--bg-elevated)]'} relative`}>
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${form.isDefault ? 'left-5' : 'left-1'}`} />
            </div>
            <span className="text-sm text-[var(--text-secondary)]">Set as default rate</span>
          </label>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={handleSave} className="btn-primary flex-1 justify-center py-2.5">
            <Check size={16} /> {rate ? 'Update' : 'Add Rate'}
          </button>
          <button onClick={onClose} className="btn-ghost px-5">Cancel</button>
        </div>
      </div>
    </div>
  )
}

export default function Settings() {
  const { data, save, handleGoogleSignIn, handleSignOut, handleSyncToDrive, handleSyncFromDrive, syncing } = useApp()
  const [rateModal, setRateModal] = useState(null) // null | 'new' | rate object
  const settings = data.settings || {}

  const handleSettingChange = (key, value) => {
    save(updateSettings({ [key]: value }, data))
  }

  const handleCurrencyChange = (code) => {
    const c = CURRENCIES.find(x => x.code === code)
    save(updateSettings({ currency: code, currencySymbol: c?.symbol || '$' }, data))
    toast.success(`Currency set to ${code}`)
  }

  const handleSaveRate = (formData) => {
    let updated
    if (rateModal && rateModal.id) {
      updated = updateRate(rateModal.id, formData, data)
      toast.success('Rate updated')
    } else {
      updated = createRate(formData, data)
      toast.success('Rate added')
    }
    if (formData.isDefault) {
      // update default rate in settings too
      updated = updateSettings({ defaultRate: formData.rate }, updated)
    }
    save(updated)
    setRateModal(null)
  }

  const handleDeleteRate = (id) => {
    if (data.rates?.length <= 1) { toast.error("Can't delete the last rate"); return }
    save(deleteRate(id, data))
    toast.success('Rate deleted')
  }

  const handleSetDefault = (id) => {
    const r = data.rates?.find(r => r.id === id)
    let updated = setDefaultRate(id, data)
    if (r) updated = updateSettings({ defaultRate: r.rate }, updated)
    save(updated)
    toast.success('Default rate updated')
  }

  return (
    <div className="p-4 lg:p-8 max-w-2xl space-y-6">
      <div className="animate-fade-up">
        <h1 className="font-display font-black text-2xl lg:text-3xl text-[var(--text-primary)] tracking-tight">Settings</h1>
        <p className="text-[var(--text-muted)] mt-1 text-sm">Configure your workspace</p>
      </div>

      {/* Account */}
      <section className="card p-5 space-y-4 animate-fade-up" style={{ animationDelay: '50ms', opacity: 0 }}>
        <h2 className="font-display font-bold text-base text-[var(--text-primary)] flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-blue-500/20 flex items-center justify-center"><LogIn size={13} className="text-blue-400" /></div>
          Google Account
        </h2>
        {data.user ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-elevated)]">
              {data.user.picture
                ? <img src={data.user.picture} className="w-10 h-10 rounded-full ring-2 ring-emerald-500/30" alt="" />
                : <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">{data.user.name[0]}</div>
              }
              <div>
                <div className="font-semibold text-[var(--text-primary)]">{data.user.name}</div>
                <div className="text-xs text-[var(--text-muted)]">{data.user.email}</div>
              </div>
              <div className="ml-auto badge badge-green text-[10px]">Connected</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={handleSyncToDrive} disabled={syncing} className="btn-ghost py-2.5 justify-center">
                {syncing ? <RefreshCw size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                Save to Drive
              </button>
              <button onClick={handleSyncFromDrive} disabled={syncing} className="btn-ghost py-2.5 justify-center">
                <DownloadCloud size={14} />
                Load from Drive
              </button>
            </div>
            {data.lastSync && (
              <p className="text-xs text-[var(--text-muted)] px-1">
                Last synced: {new Date(data.lastSync).toLocaleString()}
              </p>
            )}
            <button onClick={handleSignOut} className="btn-danger w-full justify-center py-2">
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-[var(--text-muted)]">Sign in to back up your data to Google Drive and access it from any device.</p>
            <button onClick={handleGoogleSignIn} className="btn-primary w-full justify-center py-2.5">
              <img src="https://www.google.com/favicon.ico" alt="" className="w-4 h-4 rounded" />
              Sign in with Google
            </button>
          </div>
        )}

        {/* Auto-sync toggle */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">Auto-sync to Drive</div>
            <div className="text-xs text-[var(--text-muted)]">Automatically save changes every 10 seconds</div>
          </div>
          <button onClick={() => handleSettingChange('autoSync', !settings.autoSync)}
            className={`w-11 h-6 rounded-full transition-all ${settings.autoSync ? 'bg-emerald-500' : 'bg-[var(--bg-elevated)]'} relative flex-shrink-0`}>
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${settings.autoSync ? 'left-6' : 'left-1'}`} />
          </button>
        </div>
      </section>

      {/* Currency */}
      <section className="card p-5 space-y-4 animate-fade-up" style={{ animationDelay: '100ms', opacity: 0 }}>
        <h2 className="font-display font-bold text-base text-[var(--text-primary)] flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-amber-500/20 flex items-center justify-center"><span className="text-amber-400 text-xs font-bold">$</span></div>
          Currency
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {CURRENCIES.map(c => (
            <button key={c.code} onClick={() => handleCurrencyChange(c.code)}
              className={`px-3 py-2.5 rounded-xl text-sm font-semibold transition-all border ${
                settings.currency === c.code
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                  : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}>
              <div className="font-mono text-base">{c.symbol}</div>
              <div className="text-[10px] opacity-70 mt-0.5">{c.code}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Hourly Rates */}
      <section className="card p-5 space-y-4 animate-fade-up" style={{ animationDelay: '150ms', opacity: 0 }}>
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-[var(--text-primary)] flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center"><span className="text-emerald-400 text-xs font-bold">⏱</span></div>
            Hourly Rates
          </h2>
          <button onClick={() => setRateModal('new')} className="btn-ghost py-1.5 px-3 text-xs">
            <Plus size={13} /> Add Rate
          </button>
        </div>
        <div className="space-y-2">
          {(data.rates || []).map(rate => (
            <div key={rate.id} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-colors group">
              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: rate.color }} />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-[var(--text-primary)] flex items-center gap-2">
                  {rate.name}
                  {rate.isDefault && <span className="badge badge-green text-[9px] py-0 px-1.5">Default</span>}
                </div>
                <div className="text-xs text-[var(--text-muted)] font-mono">{formatCurrency(rate.rate, settings.currency)}/hr</div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {!rate.isDefault && (
                  <button onClick={() => handleSetDefault(rate.id)}
                    className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-amber-400 transition-colors" title="Set as default">
                    <Star size={13} />
                  </button>
                )}
                <button onClick={() => setRateModal(rate)}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                  <Edit2 size={13} />
                </button>
                <button onClick={() => handleDeleteRate(rate.id)}
                  className="p-1.5 rounded-lg hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-400 transition-colors">
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* App Info */}
      <section className="card p-5 animate-fade-up" style={{ animationDelay: '200ms', opacity: 0 }}>
        <h2 className="font-display font-bold text-base text-[var(--text-primary)] flex items-center gap-2 mb-4">
          <div className="w-6 h-6 rounded-lg bg-purple-500/20 flex items-center justify-center"><Info size={13} className="text-purple-400" /></div>
          About
        </h2>
        <div className="space-y-2 text-sm text-[var(--text-muted)]">
          <div className="flex justify-between"><span>App</span><span className="text-[var(--text-secondary)] font-semibold">PayTrack</span></div>
          <div className="flex justify-between"><span>Version</span><span className="font-mono text-[var(--text-secondary)]">1.0.0</span></div>
          <div className="flex justify-between"><span>Total Sessions</span><span className="text-[var(--text-secondary)] font-semibold">{data.entries?.length || 0}</span></div>
          <div className="flex justify-between"><span>Data Storage</span><span className="text-[var(--text-secondary)] font-semibold">Local + Google Drive</span></div>
        </div>
      </section>

      {rateModal !== null && (
        <RateModal
          rate={rateModal === 'new' ? null : rateModal}
          currency={settings.currency}
          onSave={handleSaveRate}
          onClose={() => setRateModal(null)}
        />
      )}
    </div>
  )
}
