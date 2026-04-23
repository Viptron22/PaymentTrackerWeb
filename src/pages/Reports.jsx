import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts'
import {
  Download, Calendar, ChevronLeft, ChevronRight,
  Filter, Edit2, Trash2, FileSpreadsheet, TrendingUp
} from 'lucide-react'
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth,
         subMonths, eachDayOfInterval, subWeeks } from 'date-fns'
import { toast } from 'react-hot-toast'
import { useApp } from '../App.jsx'
import { deleteEntry, formatCurrency, formatHours } from '../utils/store.js'
import { exportToExcel } from '../utils/excelExport.js'

const PIE_COLORS = ['#10b981','#3b82f6','#f59e0b','#8b5cf6','#f43f5e','#06b6d4','#84cc16']

const PERIODS = [
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'last3', label: 'Last 3 Months' },
  { id: 'custom', label: 'Custom' },
]

function CustomTooltip({ active, payload, label, currency, type = 'hours' }) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-strong rounded-xl p-3 text-sm shadow-xl border border-[var(--border-strong)]">
      <div className="text-[var(--text-muted)] text-xs mb-2 font-semibold">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color || p.fill }} />
          <span className="text-[var(--text-secondary)] capitalize">{p.name}:</span>
          <span className="font-semibold text-[var(--text-primary)]">
            {p.name === 'earnings' || p.name === 'value'
              ? formatCurrency(p.value, currency)
              : formatHours(p.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function Reports() {
  const { data, save } = useApp()
  const navigate = useNavigate()
  const currency = data.settings?.currency || 'USD'

  const [period, setPeriod] = useState('month')
  const [customStart, setCustomStart] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'))
  const [customEnd, setCustomEnd] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'))

  const now = new Date()
  const ranges = {
    week: [startOfWeek(now, { weekStartsOn: 1 }), endOfWeek(now, { weekStartsOn: 1 })],
    month: [startOfMonth(now), endOfMonth(now)],
    last3: [startOfMonth(subMonths(now, 2)), endOfMonth(now)],
    custom: [new Date(customStart + 'T00:00:00'), new Date(customEnd + 'T23:59:59')],
  }

  const [rangeStart, rangeEnd] = ranges[period]

  const filtered = useMemo(() =>
    data.entries.filter(e => {
      const d = new Date(e.date)
      return d >= rangeStart && d <= rangeEnd
    }).sort((a, b) => new Date(b.date) - new Date(a.date)),
    [data.entries, period, customStart, customEnd])

  const stats = useMemo(() => ({
    hours: filtered.reduce((s, e) => s + e.hoursWorked, 0),
    earnings: filtered.reduce((s, e) => s + e.earnings, 0),
    sessions: filtered.length,
    avgHoursPerDay: filtered.length > 0 ? filtered.reduce((s, e) => s + e.hoursWorked, 0) /
      Math.max(1, [...new Set(filtered.map(e => format(new Date(e.date), 'yyyy-MM-dd')))].length) : 0,
  }), [filtered])

  // Daily chart data
  const dailyData = useMemo(() => {
    const days = eachDayOfInterval({ start: rangeStart, end: rangeEnd > now ? now : rangeEnd })
    return days.slice(-60).map(day => {
      const dayEntries = filtered.filter(e => format(new Date(e.date), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd'))
      return {
        day: format(day, days.length > 20 ? 'MMM d' : 'EEE d'),
        hours: Number(dayEntries.reduce((s, e) => s + e.hoursWorked, 0).toFixed(2)),
        earnings: Number(dayEntries.reduce((s, e) => s + e.earnings, 0).toFixed(2)),
      }
    })
  }, [filtered, period])

  // Project pie data
  const projectData = useMemo(() => {
    const map = {}
    filtered.forEach(e => {
      const p = e.project || 'General'
      map[p] = (map[p] || 0) + e.earnings
    })
    return Object.entries(map).map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value).slice(0, 7)
  }, [filtered])

  const handleDelete = (id) => {
    save(deleteEntry(id, data))
    toast.success('Entry deleted')
  }

  const handleExport = () => {
    try {
      const fileName = exportToExcel(filtered, data.settings)
      toast.success(`Exported: ${fileName}`)
    } catch (e) {
      toast.error('Export failed: ' + e.message)
    }
  }

  return (
    <div className="p-4 lg:p-8 space-y-6 max-w-7xl">

      {/* Header */}
      <div className="flex items-start justify-between animate-fade-up">
        <div>
          <h1 className="font-display font-black text-2xl lg:text-3xl text-[var(--text-primary)] tracking-tight">Reports</h1>
          <p className="text-[var(--text-muted)] mt-1 text-sm">
            {format(rangeStart, 'MMM d')} – {format(rangeEnd > now ? now : rangeEnd, 'MMM d, yyyy')}
          </p>
        </div>
        <button onClick={handleExport} className="btn-primary">
          <FileSpreadsheet size={15} />
          Export XLSX
        </button>
      </div>

      {/* Period selector */}
      <div className="flex flex-wrap gap-2 animate-fade-up" style={{ animationDelay: '50ms', opacity: 0 }}>
        <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border)]">
          {PERIODS.map(p => (
            <button key={p.id} onClick={() => setPeriod(p.id)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                period === p.id ? 'bg-emerald-500 text-white shadow-glow-green' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}>{p.label}</button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="flex items-center gap-2 glass rounded-xl px-4 py-1 border border-[var(--border)]">
            <input type="date" className="bg-transparent text-sm text-[var(--text-primary)] outline-none"
              value={customStart} onChange={e => setCustomStart(e.target.value)} />
            <span className="text-[var(--text-muted)]">→</span>
            <input type="date" className="bg-transparent text-sm text-[var(--text-primary)] outline-none"
              value={customEnd} onChange={e => setCustomEnd(e.target.value)} />
          </div>
        )}
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-fade-up" style={{ animationDelay: '100ms', opacity: 0 }}>
        {[
          { label: 'Total Hours', value: formatHours(stats.hours), color: '#3b82f6', bg: 'rgba(59,130,246,0.08)' },
          { label: 'Total Earnings', value: formatCurrency(stats.earnings, currency), color: '#10b981', bg: 'rgba(16,185,129,0.08)' },
          { label: 'Sessions', value: stats.sessions, color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
          { label: 'Avg Daily Hours', value: formatHours(stats.avgHoursPerDay), color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)' },
        ].map(({ label, value, color, bg }) => (
          <div key={label} className="stat-card p-4">
            <div className="text-[11px] text-[var(--text-muted)] font-semibold uppercase tracking-widest mb-2">{label}</div>
            <div className="font-display font-black text-xl text-[var(--text-primary)]" style={{ color }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-3 gap-4 animate-fade-up" style={{ animationDelay: '200ms', opacity: 0 }}>

        {/* Daily earnings area chart */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base text-[var(--text-primary)]">Earnings Over Time</h2>
            <span className="badge badge-green">{formatCurrency(stats.earnings, currency)}</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={dailyData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="earningsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="hoursGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--text-muted)', fontFamily: 'DM Sans' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip currency={currency} />} />
              <Area type="monotone" dataKey="earnings" name="earnings" stroke="#10b981" strokeWidth={2} fill="url(#earningsGrad)" dot={false} activeDot={{ r: 4, fill: '#10b981' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Project pie */}
        <div className="card p-5">
          <h2 className="font-display font-bold text-base text-[var(--text-primary)] mb-4">By Project</h2>
          {projectData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={projectData} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                    paddingAngle={3} dataKey="value" nameKey="name">
                    {projectData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip currency={currency} type="earnings" />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-3">
                {projectData.slice(0, 5).map((p, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-[var(--text-secondary)] truncate flex-1">{p.name}</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">{formatCurrency(p.value, currency)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-40 text-[var(--text-muted)] text-sm">No data for period</div>
          )}
        </div>
      </div>

      {/* Hours bar chart */}
      <div className="card p-5 animate-fade-up" style={{ animationDelay: '300ms', opacity: 0 }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-base text-[var(--text-primary)]">Hours Worked</h2>
          <span className="badge badge-blue">{formatHours(stats.hours)}</span>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={dailyData} barSize={20} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--text-muted)', fontFamily: 'DM Sans' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip currency={currency} />} cursor={{ fill: 'rgba(255,255,255,0.03)', radius: 4 }} />
            <Bar dataKey="hours" name="hours" fill="#3b82f6" radius={[4, 4, 0, 0]} fillOpacity={0.85} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Sessions table */}
      <div className="card animate-fade-up" style={{ animationDelay: '350ms', opacity: 0 }}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
          <h2 className="font-display font-bold text-base text-[var(--text-primary)]">
            Sessions <span className="text-[var(--text-muted)] font-normal text-sm ml-2">({filtered.length})</span>
          </h2>
          <button onClick={handleExport} className="btn-ghost text-xs py-1.5 px-3">
            <Download size={13} /> Export
          </button>
        </div>
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-[var(--text-muted)] text-sm">No sessions in this period</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  {['Date', 'Duration', 'Rate', 'Earnings', 'Project', 'Notes', ''].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry, i) => (
                  <tr key={entry.id}
                    className="border-b border-[var(--border)] hover:bg-[var(--bg-hover)] transition-colors group"
                    style={{ animationDelay: `${i * 30}ms` }}>
                    <td className="px-5 py-3.5 text-[var(--text-secondary)] whitespace-nowrap">
                      <div className="font-semibold text-[var(--text-primary)]">{format(new Date(entry.date), 'MMM d')}</div>
                      <div className="text-[10px] text-[var(--text-muted)]">{format(new Date(entry.date), 'EEEE')}</div>
                    </td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-[var(--text-primary)]">{formatHours(entry.hoursWorked)}</td>
                    <td className="px-5 py-3.5 text-[var(--text-muted)]">{formatCurrency(entry.hourlyRate, currency)}/hr</td>
                    <td className="px-5 py-3.5">
                      <span className="font-mono font-bold text-emerald-400">{formatCurrency(entry.earnings, currency)}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      {entry.project ? <span className="badge badge-blue text-[11px]">{entry.project}</span> : <span className="text-[var(--text-muted)] text-xs">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-[var(--text-muted)] max-w-[160px] truncate text-xs">{entry.notes || '—'}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => navigate(`/add/${entry.id}`)}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                          <Edit2 size={12} />
                        </button>
                        <button onClick={() => handleDelete(entry.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-400 transition-colors">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
