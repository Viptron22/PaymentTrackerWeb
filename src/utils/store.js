import { saveToGoogleDrive, loadFromGoogleDrive } from './googleDrive.js'

const STORAGE_KEY = 'paytrack_data'

const DEFAULT_DATA = {
  entries: [],
  rates: [
    { id: '1', name: 'Default', rate: 25, currency: 'USD', color: '#10b981', isDefault: true, createdAt: Date.now() }
  ],
  settings: {
    currency: 'USD',
    currencySymbol: '$',
    defaultRate: 25,
    theme: 'dark',
    weekStart: 1,
    autoSync: false,
  },
  user: null,
  lastSync: null,
}

// ─── LOCAL STORAGE ─────────────────────────────────────────────────────────

export function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(DEFAULT_DATA)
    const parsed = JSON.parse(raw)
    // Merge with defaults for any missing keys
    return {
      ...DEFAULT_DATA,
      ...parsed,
      settings: { ...DEFAULT_DATA.settings, ...parsed.settings },
    }
  } catch {
    return structuredClone(DEFAULT_DATA)
  }
}

export function saveLocal(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (e) {
    console.warn('localStorage save failed:', e)
  }
}

// ─── ENTRIES CRUD ──────────────────────────────────────────────────────────

export function createEntry(data, currentData) {
  const entry = {
    id: crypto.randomUUID(),
    ...data,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  const updated = { ...currentData, entries: [entry, ...currentData.entries] }
  saveLocal(updated)
  return { entry, data: updated }
}

export function updateEntry(id, data, currentData) {
  const entries = currentData.entries.map(e =>
    e.id === id ? { ...e, ...data, updatedAt: Date.now() } : e
  )
  const updated = { ...currentData, entries }
  saveLocal(updated)
  return updated
}

export function deleteEntry(id, currentData) {
  const entries = currentData.entries.filter(e => e.id !== id)
  const updated = { ...currentData, entries }
  saveLocal(updated)
  return updated
}

// ─── RATES CRUD ────────────────────────────────────────────────────────────

export function createRate(data, currentData) {
  const rate = { id: crypto.randomUUID(), ...data, createdAt: Date.now() }
  let rates = [...currentData.rates, rate]
  if (data.isDefault) rates = rates.map(r => ({ ...r, isDefault: r.id === rate.id }))
  const updated = { ...currentData, rates }
  saveLocal(updated)
  return updated
}

export function updateRate(id, data, currentData) {
  let rates = currentData.rates.map(r => r.id === id ? { ...r, ...data } : r)
  if (data.isDefault) rates = rates.map(r => ({ ...r, isDefault: r.id === id }))
  const updated = { ...currentData, rates }
  saveLocal(updated)
  return updated
}

export function deleteRate(id, currentData) {
  const rates = currentData.rates.filter(r => r.id !== id)
  const updated = { ...currentData, rates }
  saveLocal(updated)
  return updated
}

export function setDefaultRate(id, currentData) {
  const rates = currentData.rates.map(r => ({ ...r, isDefault: r.id === id }))
  const defaultRate = rates.find(r => r.id === id)
  const updated = {
    ...currentData,
    rates,
    settings: { ...currentData.settings, defaultRate: defaultRate?.rate ?? currentData.settings.defaultRate }
  }
  saveLocal(updated)
  return updated
}

// ─── SETTINGS ──────────────────────────────────────────────────────────────

export function updateSettings(changes, currentData) {
  const updated = { ...currentData, settings: { ...currentData.settings, ...changes } }
  saveLocal(updated)
  return updated
}

// ─── GOOGLE DRIVE SYNC ─────────────────────────────────────────────────────

export async function syncToDrive(currentData) {
  await saveToGoogleDrive(currentData)
  const updated = { ...currentData, lastSync: new Date().toISOString() }
  saveLocal(updated)
  return updated
}

export async function syncFromDrive(currentData) {
  const driveData = await loadFromGoogleDrive()
  if (!driveData) return currentData
  const merged = { ...DEFAULT_DATA, ...driveData }
  saveLocal(merged)
  return merged
}

// ─── CURRENCIES ────────────────────────────────────────────────────────────

export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'CHF', symbol: 'Fr', name: 'Swiss Franc' },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit' },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real' },
]

export function formatCurrency(amount, code = 'USD') {
  const c = CURRENCIES.find(x => x.code === code) || CURRENCIES[0]
  return `${c.symbol}${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatHours(hours) {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}
