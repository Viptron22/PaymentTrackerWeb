import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, BarChart3, UploadCloud, Download, ArrowRight, Check } from 'lucide-react'
import { useApp } from '../App.jsx'

const FEATURES = [
  { icon: Clock, title: 'Time Tracking', desc: 'Log sessions with start/end times, projects, and notes' },
  { icon: BarChart3, title: 'Rich Reports', desc: 'Charts, breakdowns by project, weekly and monthly views' },
  { icon: UploadCloud, title: 'Google Drive Sync', desc: 'Back up and restore your data across all devices' },
  { icon: Download, title: 'Excel Export', desc: '5-sheet XLSX with summary, log, weekly, monthly, projects' },
]

export default function Login() {
  const { handleGoogleSignIn } = useApp()
  const navigate = useNavigate()

  const handleGuest = () => navigate('/')

  return (
    <div className="min-h-screen flex mesh-bg">
      {/* Left panel */}
      <div className="flex-1 flex flex-col justify-center px-8 lg:px-16 py-16 max-w-xl">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-16">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-glow-green">
            <span className="font-display font-black text-white text-xl">P</span>
          </div>
          <span className="font-display font-black text-2xl text-[var(--text-primary)] tracking-tight">PayTrack</span>
        </div>

        <div className="mb-8">
          <h1 className="font-display font-black text-4xl lg:text-5xl text-[var(--text-primary)] tracking-tight leading-[1.1] mb-4">
            Track Time.<br />
            <span className="text-emerald-400">Get Paid.</span>
          </h1>
          <p className="text-[var(--text-secondary)] text-lg leading-relaxed">
            The freelancer dashboard that makes time tracking and payment calculation effortless.
          </p>
        </div>

        <div className="space-y-3 mb-10">
          <button onClick={handleGoogleSignIn}
            className="w-full flex items-center gap-3 p-4 rounded-2xl bg-white text-gray-800 font-semibold text-sm hover:bg-gray-50 transition-all hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0">
            <img src="https://www.google.com/favicon.ico" alt="" className="w-5 h-5" />
            <span className="flex-1 text-left">Continue with Google</span>
            <ArrowRight size={16} />
          </button>
          <button onClick={handleGuest}
            className="w-full flex items-center gap-3 p-4 rounded-2xl border border-[var(--border-strong)] text-[var(--text-secondary)] text-sm font-semibold hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-all">
            <div className="w-5 h-5 rounded-full border-2 border-[var(--border-strong)] flex items-center justify-center">
              <span className="text-[8px] font-bold">G</span>
            </div>
            <span className="flex-1 text-left">Continue as Guest</span>
            <span className="text-[10px] text-[var(--text-muted)] font-normal">No sync</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            'Free forever',
            'No account required',
            'Google Drive backup',
            'Excel export',
          ].map(f => (
            <div key={f} className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Check size={12} className="text-emerald-400 flex-shrink-0" />
              {f}
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="hidden lg:flex flex-1 items-center justify-center px-16 border-l border-[var(--border)]">
        <div className="w-full max-w-sm space-y-4">
          <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-widest mb-6">Everything you need</p>
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex gap-4 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--border-strong)] transition-colors">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center flex-shrink-0">
                <Icon size={18} className="text-emerald-400" />
              </div>
              <div>
                <div className="font-semibold text-sm text-[var(--text-primary)] mb-0.5">{title}</div>
                <div className="text-xs text-[var(--text-muted)] leading-relaxed">{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
