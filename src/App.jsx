import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Toaster, toast } from 'react-hot-toast'
import {
  LayoutDashboard, Clock, BarChart3, Settings, LogOut, LogIn,
  UploadCloud, DownloadCloud, RefreshCw, ChevronLeft, Menu, X, Wifi, WifiOff
} from 'lucide-react'

import { loadLocal, saveLocal, syncToDrive, syncFromDrive } from './utils/store.js'
import { initGoogleServices, signInWithGoogle, signOut as googleSignOut, setStoredToken } from './utils/googleDrive.js'

import Dashboard from './pages/Dashboard.jsx'
import AddEntry from './pages/AddEntry.jsx'
import Reports from './pages/Reports.jsx'
import SettingsPage from './pages/Settings.jsx'
import Login from './pages/Login.jsx'

// ─── App Context ─────────────────────────────────────────────────────────────

export const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

// ─── Config ───────────────────────────────────────────────────────────────────
// Replace with your Google OAuth Client ID and API Key
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com'
const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_API_KEY || 'YOUR_GOOGLE_API_KEY'

// ─── Provider ─────────────────────────────────────────────────────────────────

function AppProvider({ children }) {
  const [data, setData] = useState(() => loadLocal())
  const [googleReady, setGoogleReady] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const syncTimeout = useRef(null)

  // Initialize Google services
  useEffect(() => {
    initGoogleServices(GOOGLE_CLIENT_ID, GOOGLE_API_KEY, () => {
      setGoogleReady(true)
      // Restore session token if stored
      const storedToken = sessionStorage.getItem('gtoken')
      if (storedToken) setStoredToken(storedToken)
    })
  }, [])

  // Debounced auto-save and optional Drive sync
  const save = useCallback((newData) => {
    setData(newData)
    saveLocal(newData)
    if (newData.settings?.autoSync && newData.user && syncTimeout.current) {
      clearTimeout(syncTimeout.current)
      syncTimeout.current = setTimeout(() => quietSync(newData), 10000)
    }
  }, [])

  const quietSync = async (d) => {
    try {
      const updated = await syncToDrive(d)
      setData(updated)
    } catch { /* silent */ }
  }

  const handleGoogleSignIn = async () => {
    if (!googleReady) { toast.error('Google services loading…'); return }
    try {
      const { accessToken, profile } = await signInWithGoogle()
      sessionStorage.setItem('gtoken', accessToken)
      const user = {
        name: profile.name || 'User',
        email: profile.email || '',
        picture: profile.picture || '',
        sub: profile.sub || '',
      }
      const newData = { ...data, user }
      save(newData)
      toast.success(`Welcome, ${user.name.split(' ')[0]}!`)
      // Auto-load from Drive on sign-in
      try {
        setSyncing(true)
        const loaded = await syncFromDrive(newData)
        save({ ...loaded, user })
        toast.success('Data loaded from Google Drive')
      } catch {
        toast('Signed in — no Drive data found yet', { icon: 'ℹ️' })
      } finally {
        setSyncing(false)
      }
    } catch (e) {
      toast.error('Sign in failed. Check console.')
      console.error(e)
    }
  }

  const handleSignOut = () => {
    googleSignOut()
    sessionStorage.removeItem('gtoken')
    save({ ...data, user: null })
    toast('Signed out')
  }

  const handleSyncToDrive = async () => {
    if (!data.user) { toast.error('Sign in with Google first'); return }
    setSyncing(true)
    try {
      const updated = await syncToDrive(data)
      save(updated)
      toast.success('Saved to Google Drive ✓')
    } catch (e) {
      toast.error(`Drive sync failed: ${e.message}`)
    } finally {
      setSyncing(false)
    }
  }

  const handleSyncFromDrive = async () => {
    if (!data.user) { toast.error('Sign in with Google first'); return }
    setSyncing(true)
    try {
      const loaded = await syncFromDrive(data)
      save(loaded)
      toast.success('Restored from Google Drive ✓')
    } catch (e) {
      toast.error(`Drive restore failed: ${e.message}`)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <AppContext.Provider value={{
      data, save, googleReady, syncing,
      sidebarOpen, setSidebarOpen,
      handleGoogleSignIn, handleSignOut,
      handleSyncToDrive, handleSyncFromDrive,
    }}>
      {children}
    </AppContext.Provider>
  )
}

// ─── Layout ───────────────────────────────────────────────────────────────────

function Sidebar({ onClose }) {
  const { data, handleGoogleSignIn, handleSignOut, handleSyncToDrive, handleSyncFromDrive, syncing } = useApp()
  const location = useLocation()
  const navigate = useNavigate()

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/add', icon: Clock, label: 'Log Time' },
    { path: '/reports', icon: BarChart3, label: 'Reports' },
    { path: '/settings', icon: Settings, label: 'Settings' },
  ]

  const go = (path) => { navigate(path); onClose?.() }
  const isActive = (path) => path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-6 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center shadow-glow-green">
            <span className="font-display font-black text-white text-base">P</span>
          </div>
          <div>
            <div className="font-display font-black text-[var(--text-primary)] text-lg tracking-tight">PayTrack</div>
            <div className="text-[10px] text-[var(--text-muted)] font-mono uppercase tracking-widest">Freelance Dashboard</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map(({ path, icon: Icon, label }) => (
          <button key={path} onClick={() => go(path)} className={`nav-link ${isActive(path) ? 'active' : ''}`}>
            <Icon size={17} />
            <span>{label}</span>
            {isActive(path) && (
              <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400" />
            )}
          </button>
        ))}
      </nav>

      {/* Drive sync */}
      {data.user && (
        <div className="px-3 py-3 border-t border-[var(--border)]">
          <div className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-widest mb-2 px-2">Google Drive</div>
          <button onClick={handleSyncToDrive} disabled={syncing} className="nav-link w-full">
            {syncing ? <RefreshCw size={16} className="animate-spin" /> : <UploadCloud size={16} />}
            <span>Save to Drive</span>
          </button>
          <button onClick={handleSyncFromDrive} disabled={syncing} className="nav-link w-full">
            <DownloadCloud size={16} />
            <span>Load from Drive</span>
          </button>
          {data.lastSync && (
            <div className="mt-2 px-2 text-[10px] text-[var(--text-muted)] flex items-center gap-1.5">
              <Wifi size={10} className="text-emerald-500" />
              Synced {new Date(data.lastSync).toLocaleDateString()}
            </div>
          )}
        </div>
      )}

      {/* User / Auth */}
      <div className="px-3 py-4 border-t border-[var(--border)]">
        {data.user ? (
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 px-2 py-2">
              {data.user.picture
                ? <img src={data.user.picture} alt="" className="w-8 h-8 rounded-full ring-2 ring-emerald-500/30" />
                : <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-sm">{data.user.name[0]}</div>
              }
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">{data.user.name}</div>
                <div className="text-[10px] text-[var(--text-muted)] truncate">{data.user.email}</div>
              </div>
            </div>
            <button onClick={handleSignOut} className="nav-link text-[var(--text-muted)] hover:text-rose-400">
              <LogOut size={16} />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <button onClick={handleGoogleSignIn} className="nav-link">
            <img src="https://www.google.com/favicon.ico" alt="" className="w-4 h-4 rounded" />
            <span>Sign in with Google</span>
          </button>
        )}
      </div>
    </div>
  )
}

function Layout({ children }) {
  const { sidebarOpen, setSidebarOpen } = useApp()
  const location = useLocation()

  const titles = {
    '/': 'Dashboard',
    '/add': 'Log Time',
    '/reports': 'Reports',
    '/settings': 'Settings',
  }
  const title = titles[location.pathname] || 'PayTrack'

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg)] mesh-bg">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 glass-strong border-r border-[var(--border)] z-20">
        <Sidebar />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-72 glass-strong border-r border-[var(--border)] flex flex-col">
            <div className="flex items-center justify-between px-4 pt-4">
              <div />
              <button onClick={() => setSidebarOpen(false)} className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)]">
                <X size={18} />
              </button>
            </div>
            <Sidebar onClose={() => setSidebarOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile topbar */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-[var(--border)] glass">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]">
            <Menu size={20} />
          </button>
          <span className="font-display font-bold text-[var(--text-primary)]">{title}</span>
        </header>

        {/* Page */}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  )
}

// ─── App Root ─────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
              borderRadius: '12px',
              fontFamily: 'DM Sans, sans-serif',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error: { iconTheme: { primary: '#f43f5e', secondary: '#fff' } },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={
            <Layout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/add" element={<AddEntry />} />
                <Route path="/add/:id" element={<AddEntry />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          } />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
