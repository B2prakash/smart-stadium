/* ─── Crowd simulation engine ─────────────────────────────────────────────── */

// Fixed capacities per section (realistic stadium-sized blocks)
export const SECTION_CAPACITIES = {
  A: 6200,  // North Stand Upper
  B: 5800,  // North Stand Lower
  C: 4400,  // East Terrace Upper
  D: 4200,  // East Terrace Lower
  E: 5600,  // South Stand Upper
  F: 5400,  // South Stand Lower
  G: 4100,  // West Terrace Upper
  H: 3900,  // West Terrace Lower
  I: 2800,  // VIP Box East
  J: 2600,  // VIP Box West
  K: 5000,  // Family Zone North
  L: 5000,  // Family Zone South
}

export const TOTAL_CAPACITY = Object.values(SECTION_CAPACITIES).reduce((a, b) => a + b, 0)

// Zone adjacency graph — used for routing pathfinding
const ADJACENCY = {
  A: ['B', 'C', 'K'],
  B: ['A', 'D', 'F'],
  C: ['A', 'D', 'I'],
  D: ['B', 'C', 'E', 'H'],
  E: ['D', 'F', 'J'],
  F: ['B', 'E', 'G', 'L'],
  G: ['F', 'H', 'J'],
  H: ['D', 'G', 'I'],
  I: ['C', 'H'],
  J: ['E', 'G'],
  K: ['A', 'L'],
  L: ['F', 'K'],
}

// Behavioural profiles that drive density drift
const PROFILES = {
  hotspot:  { drift: +0.018, variance: 0.012 },  // popular zones pull fans in
  normal:   { drift: +0.004, variance: 0.008 },
  draining: { drift: -0.012, variance: 0.009 },  // concourse / toilet breaks
  stable:   { drift: 0,      variance: 0.003 },  // VIP, already seated
}

// Each section has a base behaviour that can temporarily shift
const SECTION_BASE_PROFILE = {
  A: 'hotspot', B: 'normal',   C: 'normal',   D: 'draining',
  E: 'hotspot', F: 'normal',   G: 'draining', H: 'normal',
  I: 'stable',  J: 'stable',   K: 'normal',   L: 'normal',
}

// Perlin-like smooth noise via a simple LCG + sine combo
function smoothNoise(seed, t) {
  const a = Math.sin(seed * 127.1 + t * 311.7) * 43758.5453
  return (a - Math.floor(a)) * 2 - 1   // range [-1, 1]
}

/**
 * Core tick — returns a new sections map with updated occupancy values.
 * Designed to be called every 3 s; `tick` is a monotonic counter.
 *
 * @param {Object} sections  map of id → { occupancy, ... }
 * @param {number} tick      current tick index (0, 1, 2, …)
 * @param {string} phase     'pre' | 'live' | 'halftime' | 'post'
 * @returns {Object}         new sections map
 */
export function simulateTick(sections, tick, phase = 'live') {
  const phaseModifiers = {
    pre:      { scale: 0.6, bias: -0.02 },  // filling up slowly
    live:     { scale: 1.0, bias:  0.00 },  // normal dynamics
    halftime: { scale: 1.4, bias: -0.03 },  // concourse flood → sections drain
    post:     { scale: 0.8, bias: -0.04 },  // stadium emptying
  }
  const { scale, bias } = phaseModifiers[phase] || phaseModifiers.live

  return Object.fromEntries(
    Object.entries(sections).map(([id, section]) => {
      const profile  = PROFILES[SECTION_BASE_PROFILE[id]] || PROFILES.normal
      const noise    = smoothNoise(id.charCodeAt(0), tick * 0.15) * profile.variance * scale
      const drift    = (profile.drift + bias) * scale
      const raw      = section.occupancy + drift + noise

      // Soft clamp — zones never truly empty or overflow; use logistic-like bounds
      const clamped  = Math.min(0.99, Math.max(0.05, raw))

      // Round to 1 decimal place of percentage to avoid micro-jitter in UI
      const occupancy = Math.round(clamped * 1000) / 1000

      // Derive alert state
      const alert = occupancy >= 0.92

      return [id, { ...section, occupancy, alert }]
    })
  )
}

/**
 * Dijkstra-based best route between two zones,
 * weighted by occupancy (congested zones cost more to traverse).
 *
 * @param {string}  start       section id
 * @param {string}  end         section id
 * @param {Object}  sections    map of id → { occupancy }
 * @returns {{ path: string[], cost: number }}
 */
export function findBestRoute(start, end, sections) {
  const dist  = {}
  const prev  = {}
  const unvis = new Set(Object.keys(ADJACENCY))

  Object.keys(ADJACENCY).forEach(id => { dist[id] = Infinity; prev[id] = null })
  dist[start] = 0

  while (unvis.size) {
    // Pick unvisited node with minimum distance
    let u = null
    unvis.forEach(id => { if (u === null || dist[id] < dist[u]) u = id })

    if (u === end || dist[u] === Infinity) break
    unvis.delete(u)

    for (const neighbour of (ADJACENCY[u] || [])) {
      if (!unvis.has(neighbour)) continue
      // Cost = base 1 + occupancy penalty (congested zone costs up to 3× more)
      const occ = sections[neighbour]?.occupancy ?? 0
      const edgeCost = 1 + occ * 2
      const alt = dist[u] + edgeCost
      if (alt < dist[neighbour]) {
        dist[neighbour] = alt
        prev[neighbour] = u
      }
    }
  }

  // Reconstruct path
  const path = []
  let cur = end
  while (cur) { path.unshift(cur); cur = prev[cur] }

  if (path[0] !== start) return { path: [], cost: Infinity }   // no path
  return { path, cost: Math.round(dist[end] * 10) / 10 }
}

/**
 * Returns a density tier label + raw colour tokens for a given occupancy [0-1].
 */
export function getDensityTier(occupancy) {
  if (occupancy <= 0.25) return {
    tier: 'low',    label: 'Low',      short: 'LOW',
    color: '#00FF88', colorDim: '#00CC70',
    bg: 'rgba(0,255,136,0.10)', border: 'rgba(0,255,136,0.30)',
    glow: 'rgba(0,255,136,0.20)',
    textColor: '#33ffa6',
  }
  if (occupancy <= 0.50) return {
    tier: 'moderate', label: 'Moderate', short: 'MOD',
    color: '#FFD600', colorDim: '#E6C000',
    bg: 'rgba(255,214,0,0.10)', border: 'rgba(255,214,0,0.30)',
    glow: 'rgba(255,214,0,0.18)',
    textColor: '#ffe066',
  }
  if (occupancy <= 0.75) return {
    tier: 'high',   label: 'High',     short: 'HIGH',
    color: '#FF6B00', colorDim: '#FF5500',
    bg: 'rgba(255,107,0,0.12)', border: 'rgba(255,107,0,0.35)',
    glow: 'rgba(255,107,0,0.20)',
    textColor: '#ff9633',
  }
  return {
    tier: 'critical', label: 'Critical', short: 'CRIT',
    color: '#EF4444', colorDim: '#DC2626',
    bg: 'rgba(239,68,68,0.13)', border: 'rgba(239,68,68,0.40)',
    glow: 'rgba(239,68,68,0.22)',
    textColor: '#f87171',
  }
}

/**
 * Calculates whole-stadium aggregate stats from a sections map.
 */
export function aggregateStats(sections) {
  const ids = Object.keys(sections)
  const totalCap = ids.reduce((s, id) => s + (SECTION_CAPACITIES[id] ?? 0), 0)
  const current  = ids.reduce((s, id) => {
    const cap = SECTION_CAPACITIES[id] ?? 0
    return s + Math.round(sections[id].occupancy * cap)
  }, 0)
  const overall   = totalCap ? current / totalCap : 0
  const alerts    = ids.filter(id => sections[id].alert).length
  const critical  = ids.filter(id => sections[id].occupancy >= 0.92)

  return { totalCap, current, overall, alerts, critical }
}

/**
 * Builds the initial sections map with realistic pre-seeded occupancies.
 */
export function buildInitialSections() {
  const seeds = {
    A: 0.88, B: 0.74, C: 0.66, D: 0.52,
    E: 0.91, F: 0.79, G: 0.58, H: 0.43,
    I: 0.37, J: 0.41, K: 0.83, L: 0.71,
  }
  return Object.fromEntries(
    Object.entries(seeds).map(([id, occupancy]) => [
      id,
      {
        id,
        occupancy,
        alert: occupancy >= 0.92,
        prevOccupancy: occupancy,
      },
    ])
  )
}

// Human-readable section names
export const SECTION_NAMES = {
  A: 'North Upper',  B: 'North Lower',
  C: 'East Upper',   D: 'East Lower',
  E: 'South Upper',  F: 'South Lower',
  G: 'West Upper',   H: 'West Lower',
  I: 'VIP East',     J: 'VIP West',
  K: 'Family North', L: 'Family South',
}
