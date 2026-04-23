import * as XLSX from 'xlsx'
import { formatHours } from './store.js'
import { format } from 'date-fns'

export function exportToExcel(entries, settings) {
  const currency = settings.currency || 'USD'
  const wb = XLSX.utils.book_new()

  // ─── Summary Sheet ─────────────────────────────────────────────────────
  const totalHours = entries.reduce((s, e) => s + e.hoursWorked, 0)
  const totalEarnings = entries.reduce((s, e) => s + e.earnings, 0)
  const avgRate = entries.length > 0 ? entries.reduce((s, e) => s + e.hourlyRate, 0) / entries.length : 0

  const summaryData = [
    ['PayTrack — Summary Report'],
    [`Generated: ${format(new Date(), 'dd MMM yyyy, HH:mm')}`],
    [],
    ['Metric', 'Value'],
    ['Total Sessions', entries.length],
    ['Total Hours', formatHours(totalHours)],
    [`Total Earnings (${currency})`, totalEarnings.toFixed(2)],
    ['Average Hourly Rate', `${avgRate.toFixed(2)}/hr`],
    ['Date Range', entries.length > 0
      ? `${format(new Date(Math.min(...entries.map(e => new Date(e.date)))), 'dd MMM yyyy')} – ${format(new Date(Math.max(...entries.map(e => new Date(e.date)))), 'dd MMM yyyy')}`
      : 'N/A'
    ],
  ]

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData)
  wsSummary['!cols'] = [{ wch: 25 }, { wch: 30 }]
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary')

  // ─── Work Log Sheet ────────────────────────────────────────────────────
  const logHeaders = ['Date', 'Day', 'Start Time', 'End Time', 'Hours Worked', `Rate (${currency})`, `Earnings (${currency})`, 'Project', 'Notes']
  const logRows = [...entries].sort((a, b) => new Date(b.date) - new Date(a.date)).map(e => [
    format(new Date(e.date), 'dd MMM yyyy'),
    format(new Date(e.date), 'EEEE'),
    e.startTime ? format(new Date(e.startTime), 'hh:mm a') : '-',
    e.endTime ? format(new Date(e.endTime), 'hh:mm a') : '-',
    Number(e.hoursWorked.toFixed(2)),
    Number(e.hourlyRate.toFixed(2)),
    Number(e.earnings.toFixed(2)),
    e.project || '-',
    e.notes || '-',
  ])
  logRows.push(['', '', '', 'TOTAL', Number(totalHours.toFixed(2)), '', Number(totalEarnings.toFixed(2)), '', ''])

  const wsLog = XLSX.utils.aoa_to_sheet([logHeaders, ...logRows])
  wsLog['!cols'] = [{ wch: 16 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 20 }, { wch: 35 }]
  XLSX.utils.book_append_sheet(wb, wsLog, 'Work Log')

  // ─── Weekly Sheet ──────────────────────────────────────────────────────
  const weeklyMap = {}
  entries.forEach(e => {
    const d = new Date(e.date)
    const week = `${format(d, 'yyyy')}-W${format(d, 'ww')}`
    if (!weeklyMap[week]) weeklyMap[week] = { week, hours: 0, earnings: 0, sessions: 0 }
    weeklyMap[week].hours += e.hoursWorked
    weeklyMap[week].earnings += e.earnings
    weeklyMap[week].sessions++
  })
  const weeklyRows = Object.values(weeklyMap).sort((a, b) => b.week.localeCompare(a.week))
    .map(w => [w.week, Number(w.hours.toFixed(2)), Number(w.earnings.toFixed(2)), w.sessions])
  const wsWeekly = XLSX.utils.aoa_to_sheet([
    ['Week', `Hours Worked`, `Earnings (${currency})`, 'Sessions'],
    ...weeklyRows
  ])
  wsWeekly['!cols'] = [{ wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 10 }]
  XLSX.utils.book_append_sheet(wb, wsWeekly, 'Weekly')

  // ─── Monthly Sheet ─────────────────────────────────────────────────────
  const monthlyMap = {}
  entries.forEach(e => {
    const month = format(new Date(e.date), 'yyyy-MM')
    if (!monthlyMap[month]) monthlyMap[month] = { month, label: format(new Date(e.date), 'MMMM yyyy'), hours: 0, earnings: 0, sessions: 0 }
    monthlyMap[month].hours += e.hoursWorked
    monthlyMap[month].earnings += e.earnings
    monthlyMap[month].sessions++
  })
  const monthlyRows = Object.values(monthlyMap).sort((a, b) => b.month.localeCompare(a.month))
    .map(m => [m.label, Number(m.hours.toFixed(2)), Number(m.earnings.toFixed(2)), m.sessions])
  const wsMonthly = XLSX.utils.aoa_to_sheet([
    ['Month', `Hours Worked`, `Earnings (${currency})`, 'Sessions'],
    ...monthlyRows
  ])
  wsMonthly['!cols'] = [{ wch: 18 }, { wch: 14 }, { wch: 18 }, { wch: 10 }]
  XLSX.utils.book_append_sheet(wb, wsMonthly, 'Monthly')

  // ─── Project Sheet ─────────────────────────────────────────────────────
  const projectMap = {}
  entries.forEach(e => {
    const p = e.project || 'General'
    if (!projectMap[p]) projectMap[p] = { project: p, hours: 0, earnings: 0, sessions: 0 }
    projectMap[p].hours += e.hoursWorked
    projectMap[p].earnings += e.earnings
    projectMap[p].sessions++
  })
  const projectRows = Object.values(projectMap).sort((a, b) => b.earnings - a.earnings)
    .map(p => [p.project, Number(p.hours.toFixed(2)), Number(p.earnings.toFixed(2)), p.sessions])
  const wsProject = XLSX.utils.aoa_to_sheet([
    ['Project / Client', `Hours Worked`, `Earnings (${currency})`, 'Sessions'],
    ...projectRows
  ])
  wsProject['!cols'] = [{ wch: 22 }, { wch: 14 }, { wch: 18 }, { wch: 10 }]
  XLSX.utils.book_append_sheet(wb, wsProject, 'By Project')

  // ─── Save ──────────────────────────────────────────────────────────────
  const fileName = `PayTrack_Export_${format(new Date(), 'yyyy-MM-dd')}.xlsx`
  XLSX.writeFile(wb, fileName)
  return fileName
}
