import ExcelJS from 'exceljs'
import { formatHours } from './store.js'
import { format } from 'date-fns'

export async function exportToExcel(entries, settings) {
  const currency = settings.currency || 'USD'
  const wb = new ExcelJS.Workbook()

  // ─── Summary Sheet ─────────────────────────────────────────────────────
  const totalHours = entries.reduce((s, e) => s + e.hoursWorked, 0)
  const totalEarnings = entries.reduce((s, e) => s + e.earnings, 0)
  const avgRate = entries.length > 0 ? entries.reduce((s, e) => s + e.hourlyRate, 0) / entries.length : 0

  const wsSummary = wb.addWorksheet('Summary')
  wsSummary.addRow(['PayTrack — Summary Report'])
  wsSummary.addRow([`Generated: ${format(new Date(), 'dd MMM yyyy, HH:mm')}`])
  wsSummary.addRow([])
  wsSummary.addRow(['Metric', 'Value'])
  wsSummary.addRow(['Total Sessions', entries.length])
  wsSummary.addRow(['Total Hours', formatHours(totalHours)])
  wsSummary.addRow([`Total Earnings (${currency})`, totalEarnings.toFixed(2)])
  wsSummary.addRow(['Average Hourly Rate', `${avgRate.toFixed(2)}/hr`])
  wsSummary.addRow(['Date Range', entries.length > 0
    ? `${format(new Date(Math.min(...entries.map(e => new Date(e.date)))), 'dd MMM yyyy')} – ${format(new Date(Math.max(...entries.map(e => new Date(e.date)))), 'dd MMM yyyy')}`
    : 'N/A'
  ])
  wsSummary.columns = [
    { width: 25 },
    { width: 30 }
  ]

  // ─── Work Log Sheet ────────────────────────────────────────────────────
  const wsLog = wb.addWorksheet('Work Log')
  const logHeaders = ['Date', 'Day', 'Start Time', 'End Time', 'Hours Worked', `Rate (${currency})`, `Earnings (${currency})`, 'Project', 'Notes']
  wsLog.addRow(logHeaders)
  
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
  
  logRows.forEach(row => wsLog.addRow(row))
  wsLog.addRow(['', '', '', 'TOTAL', Number(totalHours.toFixed(2)), '', Number(totalEarnings.toFixed(2)), '', ''])
  
  wsLog.columns = [
    { width: 16 },
    { width: 12 },
    { width: 12 },
    { width: 12 },
    { width: 14 },
    { width: 14 },
    { width: 16 },
    { width: 20 },
    { width: 35 }
  ]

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
  
  const wsWeekly = wb.addWorksheet('Weekly')
  wsWeekly.addRow(['Week', `Hours Worked`, `Earnings (${currency})`, 'Sessions'])
  
  const weeklyRows = Object.values(weeklyMap).sort((a, b) => b.week.localeCompare(a.week))
    .map(w => [w.week, Number(w.hours.toFixed(2)), Number(w.earnings.toFixed(2)), w.sessions])
  
  weeklyRows.forEach(row => wsWeekly.addRow(row))
  wsWeekly.columns = [
    { width: 14 },
    { width: 14 },
    { width: 18 },
    { width: 10 }
  ]

  // ─── Monthly Sheet ─────────────────────────────────────────────────────
  const monthlyMap = {}
  entries.forEach(e => {
    const month = format(new Date(e.date), 'yyyy-MM')
    if (!monthlyMap[month]) monthlyMap[month] = { month, label: format(new Date(e.date), 'MMMM yyyy'), hours: 0, earnings: 0, sessions: 0 }
    monthlyMap[month].hours += e.hoursWorked
    monthlyMap[month].earnings += e.earnings
    monthlyMap[month].sessions++
  })
  
  const wsMonthly = wb.addWorksheet('Monthly')
  wsMonthly.addRow(['Month', `Hours Worked`, `Earnings (${currency})`, 'Sessions'])
  
  const monthlyRows = Object.values(monthlyMap).sort((a, b) => b.month.localeCompare(a.month))
    .map(m => [m.label, Number(m.hours.toFixed(2)), Number(m.earnings.toFixed(2)), m.sessions])
  
  monthlyRows.forEach(row => wsMonthly.addRow(row))
  wsMonthly.columns = [
    { width: 18 },
    { width: 14 },
    { width: 18 },
    { width: 10 }
  ]

  // ─── Project Sheet ─────────────────────────────────────────────────────
  const projectMap = {}
  entries.forEach(e => {
    const p = e.project || 'General'
    if (!projectMap[p]) projectMap[p] = { project: p, hours: 0, earnings: 0, sessions: 0 }
    projectMap[p].hours += e.hoursWorked
    projectMap[p].earnings += e.earnings
    projectMap[p].sessions++
  })
  
  const wsProject = wb.addWorksheet('By Project')
  wsProject.addRow(['Project / Client', `Hours Worked`, `Earnings (${currency})`, 'Sessions'])
  
  const projectRows = Object.values(projectMap).sort((a, b) => b.earnings - a.earnings)
    .map(p => [p.project, Number(p.hours.toFixed(2)), Number(p.earnings.toFixed(2)), p.sessions])
  
  projectRows.forEach(row => wsProject.addRow(row))
  wsProject.columns = [
    { width: 22 },
    { width: 14 },
    { width: 18 },
    { width: 10 }
  ]

  // ─── Save ──────────────────────────────────────────────────────────────
  const fileName = `PayTrack_Export_${format(new Date(), 'yyyy-MM-dd')}.xlsx`
  await wb.xlsx.writeFile(fileName)
  return fileName
}
