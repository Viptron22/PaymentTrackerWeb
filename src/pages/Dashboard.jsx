import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Area, AreaChart, ReferenceLine
} from 'recharts'
import {
  Plus, TrendingUp, TrendingDown, Clock, DollarSign,
  Briefcase, Calendar, ChevronRight, Edit2, Trash2, Zap
} from 'lucide-react'
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, isToday, isYesterday } from 'date-fns'
import { useApp } from '../App.jsx'
import { deleteEntry, formatCurrency, formatHours } from '../utils/store.js'

const PERIODS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'all', label: 'All Time' },
]

function StatCard({ label, value, sub, icon: Icon, color, trend, delay = 0 }) {
  const colors = {
    green: { bg: 'rgba(16,185,129,0.08)', icon: '#10b981', glow: 'shadow-glow-green' },
    blue: { bg: 'rgba(59,130,246,0.08)', icon: '#3b82f6', glow: 'shadow-glow-blue' },
    amber: { bg: 'rgba(245,158,11,0.08)', icon: '#f59e0b' },
    purple: { bg: 'rgba(139,92,246,0.08)', icon: '#8b5cf6' },
  }
  const c = colors[color] || colors.green

  return (
    <div className={`stat-card ${color} animate-fade-up`} style={{ animationDelay: `${delay}ms`, opacity: 0 }}>
      <div className="flex items-start justify-between mb-3">
        <div className="p-2.5 rounded-xl" style={{ background: c.bg }}>
          <Icon size={18} style={{ color: c.icon }} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-semibold ${trend >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {Math.abs(trend).toFixed(0)}%
          </div>
        )}
      </div>
      <div className="font-display font-bold text-2xl text-[var(--text-primary)] tracking-tight mb-1">{value}</div>
      <div className="text-sm text-[var(--text-muted)]">{label}</div>
      {sub && <div className="text-xs text-[var(--text-muted)] mt-0.5 opacity-70">{sub}</div>}
    </div>
  )
}

function CustomTooltip({ active, payload, label, currency }) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-strong rounded-xl p-3 text-sm shadow-xl">
      <div className="text-[var(--text-muted)] text-xs mb-2 font-semibold">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-[var(--text-secondary)] capitalize">{p.name}:</span>
          <span className="font-semibold text-[var(--text-primary)]">
            {p.name === 'earnings' ? formatCurrency(p.value, currency) : formatHours(p.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

function EntryRow({ entry, currency, onEdit, onDelete }) {
  const [showConfirm, setShowConfirm] = useState(false)

  const dateLabel = isToday(new Date(entry.date)) ? 'Today'
    : isYesterday(new Date(entry.date)) ? 'Yesterday'
    : format(new Date(entry.date), 'MMM d')

  return (
    <div className="group flex items-center gap-3 p-3.5 rounded-xl hover:bg-[var(--bg-hover)] transition-all duration-200">
      <div className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center flex-shrink-0 border border-[var(--border)]">
        <Briefcase size={15} className="text-[var(--text-muted)]" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="font-semibold text-sm text-[var(--text-primary)] truncate">
            {entry.project || 'General Work'}
          </span>
          {entry.project && (
            <span className="badge badge-blue text-[10px] py-0.5 px-1.5">{entry.project}</span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span>{dateLabel}</span>
          <span className="opacity-40">·</span>
          <span>{formatHours(entry.hoursWorked)}</span>
          {entry.notes && <><span className="opacity-40">·</span><span className="truncate max-w-[120px]">{entry.notes}</span></>}
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="font-mono font-semibold text-sm text-emerald-400">{formatCurrency(entry.earnings, currency)}</div>
        <div className="text-xs text-[var(--text-muted)]">{formatCurrency(entry.hourlyRate, currency)}/hr</div>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => onEdit(entry)} className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
          <Edit2 size={13} />
        </button>
        {showConfirm ? (
          <div className="flex items-center gap-1">
            <button onClick={() => { onDelete(entry.id); setShowConfirm(false) }} className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-400 text-xs font-semibold hover:bg-rose-500/30 transition-colors">Del</button>
            <button onClick={() => setShowConfirm(false)} className="px-2 py-1 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] text-xs transition-colors">No</button>
          </div>
        ) : (
          <button onClick={() => setShowConfirm(true)} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-400 transition-colors">
            <Trash2 size={13} />
          </button>
        )}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data, save } = useApp()
  const navigate = useNavigate()
  const [period, setPeriod] = useState('week')
  const currency = data.settings?.currency || 'USD'

  const now = new Date()

  const rangeMap = {
    today: [new Date(now.setHours(0,0,0,0)), new Date(new Date().setHours(23,59,59,999))],
    week: [startOfWeek(now, { weekStartsOn: 1 }), endOfWeek(now, { weekStartsOn: 1 })],
    month: [startOfMonth(now), endOfMonth(now)],
    all: [new Date(0), new Date(8640000000000000)],
  }

  const [rangeStart, rangeEnd] = rangeMap[period]

  const filtered = useMemo(() =>
    data.entries.filter(e => {
      const d = new Date(e.date)
      return d >= rangeStart && d <= rangeEnd
    }), [data.entries, period])

  const stats = useMemo(() => ({
    hours: filtered.reduce((s, e) => s + e.hoursWorked, 0),
    earnings: filtered.reduce((s, e) => s + e.earnings, 0),
    sessions: filtered.length,
    avgRate: filtered.length ? filtered.reduce((s, e) => s + e.hourlyRate, 0) / filtered.length : 0,
  }), [filtered])

  // Chart: last 7 days
  const chartData = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const day = subDays(new Date(), 6 - i)
      const dayStart = new Date(day.setHours(0,0,0,0))
      const dayEnd = new Date(new Date(day).setHours(23,59,59,999))
      const dayEntries = data.entries.filter(e => new Date(e.date) >= dayStart && new Date(e.date) <= dayEnd)
      return {
        day: format(dayStart, 'EEE'),
        hours: Number(dayEntries.reduce((s, e) => s + e.hoursWorked, 0).toFixed(2)),
        earnings: Number(dayEntries.reduce((s, e) => s + e.earnings, 0).toFixed(2)),
      }
    })
  }, [data.entries])

  const recentEntries = useMemo(() =>
    [...data.entries].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8),
    [data.entries])

  const handleDelete = (id) => {
    const updated = deleteEntry(id, data)
    save(updated)
  }

  const totalAllTime = data.entries.reduce((s, e) => s + e.earnings, 0)
  const totalHoursAllTime = data.entries.reduce((s, e) => s + e.hoursWorked, 0)

  return (
    <div className="p-4 lg:p-8 space-y-6 max-w-7xl">

      {/* Header */}
      <div className="flex items-start justify-between animate-fade-up">
        <div>
          <h1 className="font-display font-black text-2xl lg:text-3xl text-[var(--text-primary)] tracking-tight">
            {data.user ? `Hey, ${data.user.name.split(' ')[0]} 👋` : 'Dashboard'}
          </h1>
          <p className="text-[var(--text-muted)] mt-1 text-sm">
            {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </p>
        </div>
        <button onClick={() => navigate('/add')} className="btn-primary">
          <Plus size={16} />
          Log Time
        </button>
      </div>

      {/* Period selector */}
      <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] w-fit animate-fade-up" style={{ animationDelay: '50ms', opacity: 0 }}>
        {PERIODS.map(p => (
          <button
            key={p.id}
            onClick={() => setPeriod(p.id)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
              period === p.id
                ? 'bg-emerald-500 text-white shadow-glow-green'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <StatCard label="Hours Worked" value={formatHours(stats.hours)} icon={Clock} color="blue" delay={100}
          sub={`${stats.sessions} session${stats.sessions !== 1 ? 's' : ''}`} />
        <StatCard label="Earnings" value={formatCurrency(stats.earnings, currency)} icon={DollarSign} color="green" delay={150} />
        <StatCard label="Avg Rate/hr" value={formatCurrency(stats.avgRate, currency)} icon={TrendingUp} color="amber" delay={200} />
        <StatCard label="All-Time Earned" value={formatCurrency(totalAllTime, currency)} icon={Zap} color="purple" delay={250}
          sub={`${formatHours(totalHoursAllTime)} total`} />
      </div>

      {/* Charts + Recent */}
      <div className="grid lg:grid-cols-5 gap-4 lg:gap-6">

        {/* Charts */}
        <div className="lg:col-span-3 space-y-4">
          {/* Hours bar chart */}
          <div className="card p-5 animate-fade-up" style={{ animationDelay: '300ms', opacity: 0 }}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-display font-bold text-base text-[var(--text-primary)]">Daily Hours</h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">Last 7 days</p>
              </div>
              <span className="badge badge-blue">{formatHours(chartData.reduce((s, d) => s + d.hours, 0))}</span>
            </div>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={chartData} barSize={28} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text-muted)', fontFamily: 'DM Sans' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip currency={currency} />} cursor={{ fill: 'rgba(255,255,255,0.03)', radius: 6 }} />
                <Bar dataKey="hours" name="hours" fill="#3b82f6" radius={[6, 6, 0, 0]} fillOpacity={0.9} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Earnings area chart */}
          <div className="card p-5 animate-fade-up" style={{ animationDelay: '350ms', opacity: 0 }}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-display font-bold text-base text-[var(--text-primary)]">Earnings Trend</h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">Last 7 days</p>
              </div>
              <span className="badge badge-green">{formatCurrency(chartData.reduce((s, d) => s + d.earnings, 0), currency)}</span>
            </div>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text-muted)', fontFamily: 'DM Sans' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip currency={currency} />} />
                <Area type="monotone" dataKey="earnings" name="earnings" stroke="#10b981" strokeWidth={2.5} fill="url(#earnGrad)" dot={{ fill: '#10b981', strokeWidth: 0, r: 4 }} activeDot={{ r: 6, fill: '#10b981' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent entries */}
        <div className="lg:col-span-2 card p-5 animate-fade-up" style={{ animationDelay: '400ms', opacity: 0 }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base text-[var(--text-primary)]">Recent Sessions</h2>
            <button onClick={() => navigate('/reports')} className="text-xs text-[var(--text-muted)] hover:text-emerald-400 transition-colors flex items-center gap-1 font-semibold">
              See all <ChevronRight size={12} />
            </button>
          </div>

          {recentEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] flex items-center justify-center mb-3">
                <Clock size={22} className="text-[var(--text-muted)]" />
              </div>
              <p className="text-sm font-semibold text-[var(--text-secondary)]">No sessions yet</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">Start logging your work time</p>
              <button onClick={() => navigate('/add')} className="btn-primary mt-4 text-xs py-2 px-3">
                <Plus size={13} /> Log First Session
              </button>
            </div>
          ) : (
            <div className="space-y-0.5">
              {recentEntries.map(entry => (
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  currency={currency}
                  onEdit={(e) => navigate(`/add/${e.id}`)}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
