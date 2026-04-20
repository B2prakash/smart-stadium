/* ─── Seeded noise ──────────────────────────────────────────────────────────── */
function seededRand(seed) {
  return Math.abs(Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1
}

/* ─── Crowd time series (18 points @ 10-min intervals = last 3 hours) ──────── */
export function generateCrowdTimeSeries() {
  const CAPACITY = 45_000
  const now = new Date()
  const points = []

  for (let i = 17; i >= 0; i--) {
    const t = new Date(now.getTime() - i * 10 * 60 * 1000)
    const minOfDay = t.getHours() * 60 + t.getMinutes()
    const rel = minOfDay - (19 * 60 + 30) // relative to 19:30 kickoff

    let base
    if      (rel < -90) base = 0.18 + Math.max(0, (rel + 120) / 30) * 0.12
    else if (rel < -45) base = 0.30 + (rel + 90) / 45 * 0.22
    else if (rel <   0) base = 0.52 + (rel + 45) / 45 * 0.30
    else if (rel <  45) base = 0.82 + rel / 45 * 0.10
    else if (rel <  60) base = 0.92 - (rel - 45) / 15 * 0.07  // half-time dip
    else                base = 0.85 + Math.min((rel - 60) / 40, 1) * 0.07

    base = Math.min(0.98, Math.max(0.12, base))
    const jitter = (seededRand(i * 13 + 7) - 0.5) * 0.025
    const occ = Math.round((base + jitter) * CAPACITY)
    const pct = Math.round(((base + jitter)) * 100)

    points.push({
      time:      t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      occupancy: Math.min(occ, CAPACITY),
      pct:       Math.min(pct, 100),
    })
  }
  return points
}

/* ─── Revenue time series (8 points @ 30-min intervals = last 4 hours) ─────── */
export function generateRevenueSeries() {
  const now = new Date()
  const points = []

  for (let i = 7; i >= 0; i--) {
    const t = new Date(now.getTime() - i * 30 * 60 * 1000)
    const h = t.getHours() + t.getMinutes() / 60

    let mult = 1
    if      (h >= 18.5 && h < 19.0) mult = 2.4   // gates open rush
    else if (h >= 19.0 && h < 19.5) mult = 1.9   // pre-kickoff
    else if (h >= 19.5 && h < 20.0) mult = 1.5   // 1st half lull
    else if (h >= 20.0 && h < 20.5) mult = 1.2
    else if (h >= 20.5 && h < 21.0) mult = 3.1   // half-time bonanza
    else if (h >= 21.0 && h < 21.5) mult = 1.6   // 2nd half

    const base = 7500 + seededRand(i * 17 + 3) * 5000
    const rev  = Math.round(base * mult)

    points.push({
      time:     t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      revenue:  rev,
      burgers:  Math.round(rev * 0.31),
      drinks:   Math.round(rev * 0.27),
      snacks:   Math.round(rev * 0.19),
      pizza:    Math.round(rev * 0.13),
      desserts: Math.round(rev * 0.06),
      healthy:  Math.round(rev * 0.04),
    })
  }
  return points
}

/* ─── Revenue by category (pie chart) ──────────────────────────────────────── */
export function getRevenueByCategory() {
  return [
    { name: 'Burgers & Mains', value: 43_800, color: '#FF6B00' },
    { name: 'Beverages',       value: 37_200, color: '#0066FF' },
    { name: 'Snacks',          value: 24_100, color: '#00FF88' },
    { name: 'Pizza & Wings',   value: 16_300, color: '#9B59B6' },
    { name: 'Desserts',        value:  8_900, color: '#F59E0B' },
    { name: 'Healthy',         value:  5_200, color: '#4ECDC4' },
  ]
}

/* ─── Top selling items ─────────────────────────────────────────────────────── */
export function getTopSellingItems() {
  return [
    { name: 'Thunder Smash Burger', sold: 847,  revenue: 14_399, trend: 'up'     },
    { name: 'Stadium Lager (Pint)', sold: 1203, revenue:  9_624, trend: 'up'     },
    { name: 'Truffle Fries',        sold: 692,  revenue:  6_228, trend: 'up'     },
    { name: 'BBQ Loaded Nachos',    sold: 541,  revenue:  5_410, trend: 'stable' },
    { name: 'Classic Pepperoni',    sold: 389,  revenue:  5_446, trend: 'down'   },
  ]
}

/* ─── Queue performance metrics ─────────────────────────────────────────────── */
export function getQueueMetrics() {
  return [
    { location: 'Food Alpha', waitMins: 8,  served: 342, abandoned: 12, efficiency: 96 },
    { location: 'Food Beta',  waitMins: 11, served: 287, abandoned: 23, efficiency: 91 },
    { location: 'Restrooms',  waitMins: 4,  served: 891, abandoned: 45, efficiency: 88 },
    { location: 'Merch Store',waitMins: 14, served: 156, abandoned: 31, efficiency: 83 },
    { location: 'VIP Lounge', waitMins: 3,  served:  94, abandoned:  2, efficiency: 98 },
  ]
}

/* ─── Parking lot utilization ────────────────────────────────────────────────── */
export function getParkingUtilization() {
  return [
    { lot: 'Lot A', capacity: 800, available: 302, used: 498, revenue: 9960  },
    { lot: 'Lot B', capacity: 650, available: 320, used: 330, revenue: 6600  },
    { lot: 'Lot C', capacity: 500, available: 185, used: 315, revenue: 4725  },
    { lot: 'Lot D', capacity: 400, available:  62, used: 338, revenue: 5070  },
    { lot: 'VIP',   capacity: 200, available: 147, used:  53, revenue: 2650  },
  ]
}

/* ─── Peak arrival times chart data ─────────────────────────────────────────── */
export function getPeakArrivalTimes() {
  return [
    { time: '17:00', arrivals: 95  },
    { time: '17:30', arrivals: 280 },
    { time: '18:00', arrivals: 520 },
    { time: '18:30', arrivals: 890 },
    { time: '19:00', arrivals: 1240 },
    { time: '19:15', arrivals: 960 },
    { time: '19:30', arrivals: 380 },
    { time: '20:00', arrivals: 75  },
    { time: '20:30', arrivals: 35  },
    { time: '21:00', arrivals: 18  },
  ]
}

/* ─── Operational alerts log ─────────────────────────────────────────────────── */
export function getOperationalAlerts() {
  return [
    { id: 1, time: '21:04', severity: 'warning', message: 'Section J occupancy above 90% — consider opening overflow gates', resolved: false },
    { id: 2, time: '20:58', severity: 'info',    message: 'Merch queue exceeding 15 min — recommend 2 additional staff', resolved: false },
    { id: 3, time: '20:47', severity: 'success', message: 'Lot D reaches 84% capacity — digital signage updated automatically', resolved: true  },
    { id: 4, time: '20:31', severity: 'warning', message: 'North concourse restrooms at 94% queue capacity', resolved: true  },
    { id: 5, time: '20:15', severity: 'info',    message: 'Half-time revenue surge: £18,400 processed in under 4 minutes', resolved: true  },
    { id: 6, time: '19:50', severity: 'danger',  message: 'Section F crowd density hit 97% — gates B2 & B3 reopened', resolved: true  },
    { id: 7, time: '19:22', severity: 'info',    message: 'Gate 4 pre-match queue: 210 fans, wait est. 22 min', resolved: true  },
  ]
}

/* ─── Staffing recommendations ───────────────────────────────────────────────── */
export function getStaffingRecommendations() {
  return [
    { area: 'Merch Store',     current: 3, recommended: 5, urgency: 'high'   },
    { area: 'Food Beta Stand', current: 4, recommended: 6, urgency: 'high'   },
    { area: 'North Restrooms', current: 2, recommended: 3, urgency: 'medium' },
    { area: 'Gate C Entry',    current: 4, recommended: 4, urgency: 'ok'     },
    { area: 'VIP Concierge',   current: 3, recommended: 3, urgency: 'ok'     },
  ]
}

/* ─── Resource utilization percentages ──────────────────────────────────────── */
export function getResourceUtilization() {
  return [
    { name: 'North Restrooms',    type: 'restroom',   pct: 76 },
    { name: 'South Restrooms',    type: 'restroom',   pct: 54 },
    { name: 'East Restrooms',     type: 'restroom',   pct: 88 },
    { name: 'West Restrooms',     type: 'restroom',   pct: 61 },
    { name: 'Food Alpha Stand',   type: 'concession', pct: 82 },
    { name: 'Food Beta Stand',    type: 'concession', pct: 91 },
    { name: 'VIP Bar',            type: 'concession', pct: 43 },
    { name: 'East Concessions',   type: 'concession', pct: 68 },
  ]
}

/* ─── Helpers ─────────────────────────────────────────────────────────────────── */
export function formatCurrency(n) {
  if (n >= 1_000_000) return `£${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000)     return `£${(n / 1_000).toFixed(1)}k`
  return `£${n}`
}

export function predictExitTime(matchMinute) {
  const remaining = Math.max(0, 105 - matchMinute) // 90 + avg stoppage
  const exitDate  = new Date(Date.now() + (remaining + 25) * 60 * 1000)
  return exitDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export function avgWaitTime(queues) {
  if (!queues?.length) return 0
  return Math.round(queues.reduce((s, q) => s + q.wait, 0) / queues.length)
}

export function totalRevenue(series) {
  return series.reduce((s, p) => s + p.revenue, 0)
}
