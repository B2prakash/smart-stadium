import { useState, useMemo } from 'react'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer,
} from 'recharts'
import {
  Users, Clock, TrendingUp, TrendingDown, Minus,
  AlertTriangle, CheckCircle, Info, AlertCircle,
  Car, Utensils, Shield, Zap, Activity, ChevronDown,
  ChevronUp, DollarSign, MapPin, UserCheck, Star,
} from 'lucide-react'
import { useStadium } from '../contexts/StadiumContext'
import {
  generateCrowdTimeSeries, generateRevenueSeries,
  getRevenueByCategory, getTopSellingItems,
  getQueueMetrics, getParkingUtilization, getPeakArrivalTimes,
  getOperationalAlerts, getStaffingRecommendations,
  getResourceUtilization, formatCurrency, predictExitTime, avgWaitTime, totalRevenue,
} from '../utils/analytics'

/* ─── Chart theme constants ─────────────────────────────────────────────────── */
const C = {
  primary:  '#0066FF',
  green:    '#00FF88',
  orange:   '#FF6B00',
  purple:   '#9B59B6',
  gold:     '#F59E0B',
  teal:     '#4ECDC4',
  muted:    '#64748B',
  grid:     'rgba(45,55,72,0.45)',
  surface:  'rgba(22,28,40,0.95)',
}

const tickStyle  = { fill: C.muted, fontSize: 10 }
const gridProps  = { stroke: C.grid, strokeDasharray: '3 3' }
const axisCommon = { tick: tickStyle, axisLine: false, tickLine: false }

/* ─── Dark tooltip ──────────────────────────────────────────────────────────── */
function DarkTooltip({ active, payload, label, prefix = '', suffix = '' }) {
  if (!active || !payload?.length) return null
  return (
    <div
      className="rounded-xl border border-[#2D3748] text-xs shadow-xl py-2 px-3 min-w-[120px]"
      style={{ background: C.surface, backdropFilter: 'blur(8px)' }}
    >
      {label && <p className="text-neutral-500 mb-1.5 font-medium">{label}</p>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-1.5 mb-0.5">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span className="text-neutral-400">{p.name}:</span>
          <span className="text-white font-semibold">{prefix}{typeof p.value === 'number' ? p.value.toLocaleString() : p.value}{suffix}</span>
        </div>
      ))}
    </div>
  )
}

/* ─── Section wrapper ──────────────────────────────────────────────────────── */
function Section({ icon: Icon, title, iconColor = C.primary, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div
      className="rounded-2xl border border-[#2D3748] overflow-hidden"
      style={{ background: 'rgba(17,22,35,0.7)' }}
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3
                   hover:bg-white/[0.02] transition-colors duration-150"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: `${iconColor}22`, border: `1px solid ${iconColor}44` }}
          >
            <Icon size={14} style={{ color: iconColor }} />
          </span>
          <span className="text-white font-bold text-sm">{title}</span>
        </div>
        {open
          ? <ChevronUp size={14} className="text-neutral-500" />
          : <ChevronDown size={14} className="text-neutral-500" />
        }
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  )
}

/* ─── Stat card ─────────────────────────────────────────────────────────────── */
function StatCard({ label, value, sub, icon: Icon, iconColor, delta, deltaLabel }) {
  const up   = delta > 0
  const flat = delta === 0
  return (
    <div
      className="rounded-xl border border-[#2D3748] p-3 flex flex-col gap-2"
      style={{ background: 'rgba(22,28,40,0.8)' }}
    >
      <div className="flex items-start justify-between">
        <span className="text-neutral-500 text-[11px] font-medium leading-tight">{label}</span>
        <span
          className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: `${iconColor}20` }}
        >
          <Icon size={12} style={{ color: iconColor }} />
        </span>
      </div>
      <div>
        <p className="text-white text-xl font-extrabold tabular-nums leading-none">{value}</p>
        {sub && <p className="text-neutral-500 text-[10px] mt-0.5">{sub}</p>}
      </div>
      {deltaLabel && (
        <div className="flex items-center gap-1">
          {flat
            ? <Minus size={10} className="text-neutral-500" />
            : up
              ? <TrendingUp size={10} style={{ color: C.green }} />
              : <TrendingDown size={10} style={{ color: C.orange }} />
          }
          <span
            className="text-[10px] font-semibold"
            style={{ color: flat ? C.muted : up ? C.green : C.orange }}
          >
            {deltaLabel}
          </span>
        </div>
      )}
    </div>
  )
}

/* ─── 1. Overview Stats ─────────────────────────────────────────────────────── */
function OverviewStats({ state, revSeries }) {
  const { event, queues } = state
  const fillPct = Math.round((event.attendance / event.capacity) * 100)
  const activeQ = queues.filter(q => q.status !== 'low').length
  const rev     = totalRevenue(revSeries)
  const avgWait = avgWaitTime(queues)

  return (
    <div className="grid grid-cols-2 gap-3 mb-4">
      <StatCard
        label="Total Attendees"
        value={event.attendance.toLocaleString()}
        sub={`${fillPct}% capacity`}
        icon={Users}
        iconColor={C.primary}
        delta={1}
        deltaLabel="+840 since last hour"
      />
      <StatCard
        label="Active Queues"
        value={activeQ}
        sub={`${queues.length} total locations`}
        icon={Clock}
        iconColor={C.orange}
        delta={activeQ > 2 ? -1 : 0}
        deltaLabel={activeQ > 2 ? 'Above baseline' : 'Normal levels'}
      />
      <StatCard
        label="Total Revenue"
        value={formatCurrency(rev)}
        sub="Across all stands"
        icon={DollarSign}
        iconColor={C.green}
        delta={1}
        deltaLabel="+18% vs last match"
      />
      <StatCard
        label="Avg Wait Time"
        value={`${avgWait} min`}
        sub="All queue locations"
        icon={Activity}
        iconColor={C.purple}
        delta={avgWait > 10 ? -1 : 1}
        deltaLabel={avgWait > 10 ? 'Up from 8 min' : 'Down from 14 min'}
      />
    </div>
  )
}

/* ─── 2. Crowd Analytics ────────────────────────────────────────────────────── */
function CrowdAnalytics({ crowdSeries }) {
  const peak = crowdSeries.reduce((best, p) => p.pct > best.pct ? p : best, crowdSeries[0])

  return (
    <Section icon={Users} title="Crowd Analytics" iconColor={C.primary}>
      {/* Peak prediction banner */}
      <div
        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 mb-4 text-xs"
        style={{ background: `${C.primary}15`, border: `1px solid ${C.primary}30` }}
      >
        <Zap size={13} style={{ color: C.primary }} className="flex-shrink-0" />
        <div>
          <span className="text-white font-semibold">Peak tonight: </span>
          <span className="text-neutral-300">
            {peak.time} — {peak.pct}% capacity ({peak.occupancy.toLocaleString()} fans).{' '}
          </span>
          <span style={{ color: C.green }} className="font-semibold">
            Expected decline post-match around {predictExitTime(67)}.
          </span>
        </div>
      </div>

      {/* Area chart */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-2">
        Stadium occupancy — last 3 hours
      </p>
      <div className="h-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={crowdSeries} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="crowdGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={C.primary} stopOpacity={0.35} />
                <stop offset="95%" stopColor={C.primary} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid {...gridProps} vertical={false} />
            <XAxis dataKey="time" {...axisCommon} interval={4} />
            <YAxis
              {...axisCommon}
              tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
              domain={[0, 50000]}
            />
            <Tooltip content={<DarkTooltip />} />
            <Area
              type="monotone"
              dataKey="occupancy"
              name="Fans"
              stroke={C.primary}
              strokeWidth={2}
              fill="url(#crowdGrad)"
              dot={false}
              activeDot={{ r: 4, fill: C.primary }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Section occupancy mini-grid */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mt-4 mb-2">
        Section breakdown (live)
      </p>
      <div className="grid grid-cols-3 gap-2">
        {[
          { id: 'A', name: 'North Stand',  pct: 92 },
          { id: 'B', name: 'South Stand',  pct: 78 },
          { id: 'C', name: 'East Terrace', pct: 85 },
          { id: 'D', name: 'West Terrace', pct: 61 },
          { id: 'E', name: 'VIP Suite',    pct: 55 },
          { id: 'F', name: 'Family Zone',  pct: 88 },
        ].map(s => {
          const color = s.pct >= 90 ? '#EF4444' : s.pct >= 80 ? '#FF6B00' : s.pct >= 60 ? '#F59E0B' : C.green
          return (
            <div
              key={s.id}
              className="rounded-lg p-2"
              style={{ background: `${color}12`, border: `1px solid ${color}30` }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-neutral-400 text-[10px] font-medium">{s.id}</span>
                <span className="font-bold text-[11px]" style={{ color }}>{s.pct}%</span>
              </div>
              <p className="text-neutral-500 text-[9px] truncate">{s.name}</p>
              <div className="mt-1.5 h-1 rounded-full bg-[#1E2533]">
                <div
                  className="h-1 rounded-full transition-all duration-500"
                  style={{ width: `${s.pct}%`, background: color }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </Section>
  )
}

/* ─── 3. Queue Performance ──────────────────────────────────────────────────── */
function QueuePerformance({ metrics }) {
  const chartData = metrics.map(m => ({
    name:       m.location.replace(' Stand', '').replace(' Store', ''),
    wait:       m.waitMins,
    abandoned:  m.abandoned,
  }))

  return (
    <Section icon={Clock} title="Queue Performance" iconColor={C.orange}>
      {/* Bar chart */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-2">
        Wait time by location (min)
      </p>
      <div className="h-[160px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }} barSize={18}>
            <CartesianGrid {...gridProps} vertical={false} />
            <XAxis dataKey="name" {...axisCommon} tick={{ ...tickStyle, fontSize: 9 }} />
            <YAxis {...axisCommon} />
            <Tooltip content={<DarkTooltip suffix=" min" />} />
            <Bar dataKey="wait" name="Wait" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell
                  key={i}
                  fill={entry.wait >= 12 ? C.orange : entry.wait >= 8 ? C.gold : C.green}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Metrics table */}
      <div className="mt-4 rounded-xl overflow-hidden border border-[#2D3748]">
        <div
          className="grid grid-cols-4 px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-neutral-500"
          style={{ background: 'rgba(45,55,72,0.3)' }}
        >
          <span>Location</span>
          <span className="text-center">Served</span>
          <span className="text-center">Abandon</span>
          <span className="text-right">Efficiency</span>
        </div>
        {metrics.map((m, i) => (
          <div
            key={m.location}
            className="grid grid-cols-4 px-3 py-2.5 text-xs border-t border-[#2D3748] items-center"
            style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}
          >
            <span className="text-neutral-300 font-medium text-[11px] truncate">{m.location}</span>
            <span className="text-center text-neutral-400">{m.served}</span>
            <span className="text-center" style={{ color: m.abandoned > 20 ? C.orange : C.muted }}>
              {m.abandoned}
            </span>
            <div className="flex items-center justify-end gap-1.5">
              <div className="w-12 h-1 rounded-full bg-[#1E2533] overflow-hidden">
                <div
                  className="h-1 rounded-full"
                  style={{
                    width: `${m.efficiency}%`,
                    background: m.efficiency >= 95 ? C.green : m.efficiency >= 85 ? C.gold : C.orange,
                  }}
                />
              </div>
              <span
                className="font-semibold text-[10px] w-7 text-right"
                style={{ color: m.efficiency >= 95 ? C.green : m.efficiency >= 85 ? C.gold : C.orange }}
              >
                {m.efficiency}%
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Abandonment rate summary */}
      <div
        className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-xs"
        style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}
      >
        <AlertTriangle size={12} style={{ color: C.gold }} className="flex-shrink-0" />
        <span className="text-neutral-400">
          Overall abandonment rate:{' '}
          <span className="text-white font-semibold">
            {Math.round(metrics.reduce((s, m) => s + m.abandoned, 0) /
              Math.max(1, metrics.reduce((s, m) => s + m.served + m.abandoned, 0)) * 100)}%
          </span>
          {' '}— highest at Merch Store (16.6%)
        </span>
      </div>
    </Section>
  )
}

/* ─── 4. Revenue Analytics ──────────────────────────────────────────────────── */
function RevenueAnalytics({ revSeries, byCategory, topItems }) {
  const total = totalRevenue(revSeries)

  const RADIAN = Math.PI / 180
  const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    if (percent < 0.07) return null
    const r  = innerRadius + (outerRadius - innerRadius) * 0.55
    const x  = cx + r * Math.cos(-midAngle * RADIAN)
    const y  = cy + r * Math.sin(-midAngle * RADIAN)
    return (
      <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={9} fontWeight={700}>
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  return (
    <Section icon={DollarSign} title="Revenue Analytics" iconColor={C.green}>
      {/* KPI banner */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        {[
          { label: 'Total Revenue',      val: formatCurrency(total),                      color: C.green  },
          { label: 'Revenue / Attendee', val: `£${(total / 42800).toFixed(2)}`,           color: C.teal   },
          { label: 'Avg Order Value',    val: '£14.80',                                   color: C.gold   },
          { label: 'Transactions',       val: (Math.round(total / 14.8)).toLocaleString(), color: C.purple },
        ].map(k => (
          <div
            key={k.label}
            className="rounded-xl p-2.5"
            style={{ background: `${k.color}10`, border: `1px solid ${k.color}25` }}
          >
            <p className="text-neutral-500 text-[10px] mb-0.5">{k.label}</p>
            <p className="font-extrabold text-sm" style={{ color: k.color }}>{k.val}</p>
          </div>
        ))}
      </div>

      {/* Area chart: sales over time */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-2">
        Sales over time
      </p>
      <div className="h-[150px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={revSeries} margin={{ top: 4, right: 4, bottom: 0, left: -10 }}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={C.green}  stopOpacity={0.35} />
                <stop offset="95%" stopColor={C.green}  stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid {...gridProps} vertical={false} />
            <XAxis dataKey="time" {...axisCommon} />
            <YAxis {...axisCommon} tickFormatter={v => `£${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<DarkTooltip prefix="£" />} />
            <Area
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              stroke={C.green}
              strokeWidth={2}
              fill="url(#revGrad)"
              dot={false}
              activeDot={{ r: 4, fill: C.green }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Pie chart: by category */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mt-4 mb-2">
        Sales by category
      </p>
      <div className="flex items-center gap-3">
        <div className="h-[130px] flex-shrink-0" style={{ width: 130 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={byCategory}
                cx="50%"
                cy="50%"
                innerRadius={35}
                outerRadius={58}
                paddingAngle={2}
                dataKey="value"
                labelLine={false}
                label={renderLabel}
              >
                {byCategory.map((e, i) => (
                  <Cell key={i} fill={e.color} stroke="none" />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const d = payload[0]
                  return (
                    <div
                      className="rounded-xl border border-[#2D3748] text-xs shadow-xl py-2 px-3"
                      style={{ background: C.surface }}
                    >
                      <p style={{ color: d.payload.color }} className="font-bold">{d.payload.name}</p>
                      <p className="text-white">{formatCurrency(d.value)}</p>
                    </div>
                  )
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex-1 space-y-1.5 min-w-0">
          {byCategory.map(c => (
            <div key={c.name} className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: c.color }} />
              <span className="text-neutral-400 text-[10px] flex-1 truncate">{c.name}</span>
              <span className="text-neutral-200 text-[10px] font-semibold flex-shrink-0">
                {formatCurrency(c.value)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Top 5 items */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mt-4 mb-2">
        Top 5 selling items
      </p>
      <div className="space-y-2">
        {topItems.map((item, i) => (
          <div key={item.name} className="flex items-center gap-3">
            <span
              className="w-5 h-5 rounded-lg text-[10px] font-extrabold flex items-center justify-center flex-shrink-0"
              style={{
                background: i === 0 ? `${C.gold}25` : 'rgba(45,55,72,0.5)',
                color:      i === 0 ? C.gold : C.muted,
              }}
            >
              {i + 1}
            </span>
            <span className="flex-1 text-neutral-300 text-xs truncate">{item.name}</span>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="text-neutral-500 text-[10px]">{item.sold} sold</span>
              {item.trend === 'up'
                ? <TrendingUp  size={10} style={{ color: C.green  }} />
                : item.trend === 'down'
                ? <TrendingDown size={10} style={{ color: C.orange }} />
                : <Minus       size={10} className="text-neutral-600" />
              }
              <span className="text-white text-[10px] font-semibold">{formatCurrency(item.revenue)}</span>
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}

/* ─── 5. Parking Metrics ────────────────────────────────────────────────────── */
function ParkingMetrics({ lots, arrivals }) {
  const utilizationData = lots.map(l => ({
    lot:  l.lot,
    pct:  Math.round(l.used / l.capacity * 100),
    used: l.used,
    free: l.capacity - l.used,
  }))
  const revenueData = lots.map(l => ({ lot: l.lot, revenue: l.revenue }))
  const totalRev = lots.reduce((s, l) => s + l.revenue, 0)

  return (
    <Section icon={Car} title="Parking Metrics" iconColor={C.teal}>
      {/* KPI row */}
      <div className="flex gap-2 mb-4">
        {[
          { label: 'Total Revenue', val: formatCurrency(totalRev), color: C.teal   },
          { label: 'Spaces Used',   val: lots.reduce((s, l) => s + l.used, 0).toLocaleString(), color: C.primary },
          { label: 'Lots Near Full',val: lots.filter(l => l.used / l.capacity > 0.85).length + ' lots', color: C.orange },
        ].map(k => (
          <div
            key={k.label}
            className="flex-1 rounded-xl p-2.5"
            style={{ background: `${k.color}10`, border: `1px solid ${k.color}25` }}
          >
            <p className="text-neutral-500 text-[9px] leading-tight mb-0.5">{k.label}</p>
            <p className="font-extrabold text-sm leading-none" style={{ color: k.color }}>{k.val}</p>
          </div>
        ))}
      </div>

      {/* Utilization bar chart */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-2">
        Lot utilization (%)
      </p>
      <div className="h-[140px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={utilizationData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }} barSize={22}>
            <CartesianGrid {...gridProps} vertical={false} />
            <XAxis dataKey="lot"  {...axisCommon} />
            <YAxis {...axisCommon} domain={[0, 100]} tickFormatter={v => `${v}%`} />
            <Tooltip content={<DarkTooltip suffix="%" />} />
            <Bar dataKey="pct" name="Filled" radius={[4, 4, 0, 0]}>
              {utilizationData.map((d, i) => (
                <Cell
                  key={i}
                  fill={d.pct >= 90 ? '#EF4444' : d.pct >= 80 ? C.orange : d.pct >= 60 ? C.gold : C.teal}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Revenue by lot */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mt-4 mb-2">
        Revenue by lot
      </p>
      <div className="h-[120px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={revenueData} margin={{ top: 4, right: 4, bottom: 0, left: -10 }} barSize={22}>
            <CartesianGrid {...gridProps} vertical={false} />
            <XAxis dataKey="lot" {...axisCommon} />
            <YAxis {...axisCommon} tickFormatter={v => `£${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<DarkTooltip prefix="£" />} />
            <Bar dataKey="revenue" name="Revenue" fill={C.teal} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Peak arrivals */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mt-4 mb-2">
        Peak arrival times
      </p>
      <div className="h-[120px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={arrivals} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid {...gridProps} vertical={false} />
            <XAxis dataKey="time" {...axisCommon} tick={{ ...tickStyle, fontSize: 9 }} />
            <YAxis {...axisCommon} />
            <Tooltip content={<DarkTooltip suffix=" cars" />} />
            <Line
              type="monotone"
              dataKey="arrivals"
              name="Arrivals"
              stroke={C.purple}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: C.purple }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Section>
  )
}

/* ─── 6. Operational Insights ───────────────────────────────────────────────── */
const SEVERITY_META = {
  danger:  { Icon: AlertCircle,  color: '#EF4444', bg: 'rgba(239,68,68,0.1)',    border: 'rgba(239,68,68,0.25)'   },
  warning: { Icon: AlertTriangle,color: C.orange,  bg: 'rgba(255,107,0,0.08)',   border: 'rgba(255,107,0,0.2)'    },
  info:    { Icon: Info,         color: C.primary, bg: 'rgba(0,102,255,0.08)',   border: 'rgba(0,102,255,0.2)'    },
  success: { Icon: CheckCircle,  color: C.green,   bg: 'rgba(0,255,136,0.07)',   border: 'rgba(0,255,136,0.18)'   },
}

const URGENCY_META = {
  high:   { label: 'ACTION NEEDED', color: C.orange },
  medium: { label: 'MONITOR',       color: C.gold   },
  ok:     { label: 'OPTIMAL',       color: C.green  },
}

function OperationalInsights({ alerts, staffing, resources, matchMinute }) {
  const exitTime = predictExitTime(matchMinute)
  const active   = alerts.filter(a => !a.resolved)
  const resolved = alerts.filter(a =>  a.resolved)

  return (
    <Section icon={Shield} title="Operational Insights" iconColor={C.purple}>

      {/* Predicted exit time */}
      <div
        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 mb-4 text-xs"
        style={{ background: `${C.purple}15`, border: `1px solid ${C.purple}30` }}
      >
        <MapPin size={13} style={{ color: C.purple }} className="flex-shrink-0" />
        <div>
          <span className="text-neutral-300">Predicted post-game exit surge: </span>
          <span className="text-white font-extrabold">{exitTime}</span>
          <span className="text-neutral-400"> — est. {Math.ceil((105 - matchMinute))} min remaining.</span>
          <span style={{ color: C.gold }} className="font-semibold"> Open all exit gates at {exitTime}.</span>
        </div>
      </div>

      {/* Active alerts */}
      {active.length > 0 && (
        <>
          <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-2">
            Active alerts ({active.length})
          </p>
          <div className="space-y-2 mb-4">
            {active.map(a => {
              const m = SEVERITY_META[a.severity]
              return (
                <div
                  key={a.id}
                  className="flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-xs"
                  style={{ background: m.bg, border: `1px solid ${m.border}` }}
                >
                  <m.Icon size={13} style={{ color: m.color }} className="flex-shrink-0 mt-px" />
                  <div className="min-w-0">
                    <p className="text-neutral-200 leading-snug">{a.message}</p>
                    <p className="text-neutral-600 text-[9px] mt-0.5">{a.time}</p>
                  </div>
                  <span
                    className="flex-shrink-0 text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase"
                    style={{ background: `${m.color}25`, color: m.color }}
                  >
                    NEW
                  </span>
                </div>
              )
            })}
          </div>
        </>
      )}

      {/* Resolved alerts */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-2">
        Incident log
      </p>
      <div className="space-y-1.5 mb-4">
        {resolved.map(a => {
          const m = SEVERITY_META[a.severity]
          return (
            <div
              key={a.id}
              className="flex items-start gap-2.5 px-3 py-2 rounded-xl text-xs"
              style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(45,55,72,0.4)' }}
            >
              <m.Icon size={12} className="flex-shrink-0 mt-px" style={{ color: C.muted }} />
              <div className="flex-1 min-w-0">
                <p className="text-neutral-500 leading-snug text-[11px]">{a.message}</p>
              </div>
              <span className="text-neutral-600 text-[9px] flex-shrink-0">{a.time}</span>
            </div>
          )
        })}
      </div>

      {/* Resource utilization */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-2">
        Resource utilization
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 mb-4">
        {resources.map(r => {
          const color = r.pct >= 85 ? C.orange : r.pct >= 65 ? C.gold : C.green
          return (
            <div key={r.name}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-neutral-500 text-[10px] truncate max-w-[80%]">{r.name}</span>
                <span className="text-[10px] font-bold" style={{ color }}>{r.pct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#1E2533]">
                <div
                  className="h-1.5 rounded-full transition-all duration-700"
                  style={{ width: `${r.pct}%`, background: color }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Staffing recommendations */}
      <p className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-2">
        Staffing recommendations
      </p>
      <div className="rounded-xl overflow-hidden border border-[#2D3748]">
        <div
          className="grid grid-cols-3 px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-neutral-500"
          style={{ background: 'rgba(45,55,72,0.3)' }}
        >
          <span>Area</span>
          <span className="text-center">Now / Needed</span>
          <span className="text-right">Status</span>
        </div>
        {staffing.map((s, i) => {
          const u = URGENCY_META[s.urgency]
          return (
            <div
              key={s.area}
              className="grid grid-cols-3 px-3 py-2.5 text-xs border-t border-[#2D3748] items-center"
              style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}
            >
              <span className="text-neutral-300 text-[11px] truncate">{s.area}</span>
              <div className="flex items-center justify-center gap-1 text-[11px]">
                <span className="text-white font-bold">{s.current}</span>
                <span className="text-neutral-600">/</span>
                <span style={{ color: s.current < s.recommended ? C.orange : C.green }} className="font-bold">
                  {s.recommended}
                </span>
                <UserCheck size={9} className="text-neutral-600" />
              </div>
              <div className="flex justify-end">
                <span
                  className="text-[8px] font-extrabold px-1.5 py-0.5 rounded-full uppercase"
                  style={{ background: `${u.color}20`, color: u.color }}
                >
                  {u.label}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </Section>
  )
}

/* ─── Access-denied guard ───────────────────────────────────────────────────── */
function AccessDenied() {
  const { toggleAdmin } = useStadium()
  return (
    <div className="flex flex-col items-center justify-center h-full gap-5 py-20 px-6">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center border border-[#2D3748]"
        style={{ background: 'rgba(255,107,0,0.1)' }}
      >
        <Shield size={28} style={{ color: C.orange }} />
      </div>
      <div className="text-center">
        <h3 className="text-white text-lg font-extrabold mb-1">Admin Access Required</h3>
        <p className="text-neutral-500 text-sm">
          This dashboard is only visible to stadium operations staff.
        </p>
      </div>
      <button
        onClick={toggleAdmin}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold
                   border transition-all duration-200 active:scale-95"
        style={{
          background: 'rgba(255,107,0,0.12)',
          borderColor: 'rgba(255,107,0,0.35)',
          color: C.orange,
        }}
      >
        <Shield size={14} />
        Enable Admin Mode
      </button>
    </div>
  )
}

/* ─── Main component ────────────────────────────────────────────────────────── */
export default function AdminDashboard() {
  const { state } = useStadium()
  const { event, queues, isAdmin } = state

  const crowdSeries = useMemo(generateCrowdTimeSeries,  [])
  const revSeries   = useMemo(generateRevenueSeries,    [])
  const byCategory  = useMemo(getRevenueByCategory,     [])
  const topItems    = useMemo(getTopSellingItems,        [])
  const queueMeta   = useMemo(getQueueMetrics,          [])
  const parkingLots = useMemo(getParkingUtilization,    [])
  const arrivals    = useMemo(getPeakArrivalTimes,      [])
  const opAlerts    = useMemo(getOperationalAlerts,     [])
  const staffing    = useMemo(getStaffingRecommendations,[])
  const resources   = useMemo(getResourceUtilization,   [])

  if (!isAdmin) return <AccessDenied />

  return (
    <div className="px-4 py-4 space-y-3 pb-6">
      {/* Page header */}
      <div className="flex items-center justify-between mb-1">
        <div>
          <h2 className="text-white text-base font-extrabold leading-tight">Operations Centre</h2>
          <p className="text-neutral-500 text-xs mt-0.5">
            {event.stadiumName} · Live · {event.matchMinute}'
          </p>
        </div>
        <div
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold"
          style={{
            background: 'rgba(0,255,136,0.1)',
            border: '1px solid rgba(0,255,136,0.3)',
            color: C.green,
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: C.green, boxShadow: `0 0 6px ${C.green}` }}
          />
          LIVE DATA
        </div>
      </div>

      <OverviewStats state={state} revSeries={revSeries} />
      <CrowdAnalytics  crowdSeries={crowdSeries} />
      <QueuePerformance metrics={queueMeta} />
      <RevenueAnalytics revSeries={revSeries} byCategory={byCategory} topItems={topItems} />
      <ParkingMetrics   lots={parkingLots} arrivals={arrivals} />
      <OperationalInsights
        alerts={opAlerts}
        staffing={staffing}
        resources={resources}
        matchMinute={event.matchMinute}
      />
    </div>
  )
}
