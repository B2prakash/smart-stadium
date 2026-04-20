import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Users, AlertTriangle, Navigation, TrendingUp, TrendingDown,
  Minus, RefreshCw, CheckCircle2, X, MapPin, Zap, ChevronRight,
} from 'lucide-react'
import {
  simulateTick, findBestRoute, getDensityTier,
  aggregateStats, buildInitialSections,
  SECTION_CAPACITIES, SECTION_NAMES, TOTAL_CAPACITY,
} from '../utils/crowdSimulation'

/* ─── Constants ──────────────────────────────────────────────────────────── */
const SECTION_IDS = ['A','B','C','D','E','F','G','H','I','J','K','L']
const ROUTE_ORIGIN  = 'K'   // default "your location"
const ROUTE_TARGETS = ['A','E','I','J']  // findable destinations

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function fmt(n) { return n.toLocaleString('en-GB') }

function TrendIcon({ curr, prev, size = 12 }) {
  const delta = curr - prev
  if (Math.abs(delta) < 0.005) return <Minus size={size} className="text-neutral-500" />
  return delta > 0
    ? <TrendingUp  size={size} className="text-red-400" />
    : <TrendingDown size={size} className="text-secondary-400" />
}

/* ─── Top Stats Panel ────────────────────────────────────────────────────── */
function StatsPanel({ stats, prevStats, tick }) {
  const pctFmt = v => (v * 100).toFixed(1) + '%'
  const trend  = stats.overall - prevStats.overall

  return (
    <div
      className="relative rounded-2xl overflow-hidden mb-4"
      style={{
        background: 'linear-gradient(135deg, #0D1117 0%, #0a1628 60%, #0D1117 100%)',
        border: '1px solid rgba(0,102,255,0.2)',
        boxShadow: '0 0 40px rgba(0,102,255,0.08), inset 0 1px 0 rgba(255,255,255,0.05)',
      }}
    >
      {/* Top accent bar */}
      <div className="h-0.5" style={{ background: 'linear-gradient(90deg, #0066FF, #00FF88, #FF6B00)' }} />

      <div className="p-4">
        {/* Header row */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: 'rgba(0,102,255,0.2)', border: '1px solid rgba(0,102,255,0.3)' }}
            >
              <Users size={14} className="text-primary-400" />
            </div>
            <span className="text-white font-bold text-sm">Stadium Overview</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="live-dot text-[10px]">LIVE</span>
            <span className="text-neutral-600 text-[10px] tabular-nums">·  tick {tick}</span>
          </div>
        </div>

        {/* Four stat tiles */}
        <div className="grid grid-cols-2 gap-2">
          {/* Capacity */}
          <div
            className="rounded-xl p-3"
            style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.5)' }}
          >
            <div className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-1">
              Total Capacity
            </div>
            <div className="text-white font-extrabold text-xl tabular-nums leading-none">
              {fmt(TOTAL_CAPACITY)}
            </div>
          </div>

          {/* Current occupancy */}
          <div
            className="rounded-xl p-3"
            style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.5)' }}
          >
            <div className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-1">
              Current Fans
            </div>
            <div
              className="font-extrabold text-xl tabular-nums leading-none"
              style={{ color: '#00FF88', textShadow: '0 0 12px rgba(0,255,136,0.4)' }}
            >
              {fmt(stats.current)}
            </div>
          </div>

          {/* Density */}
          <div
            className="rounded-xl p-3 relative overflow-hidden"
            style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.5)' }}
          >
            <div className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-1">
              Overall Density
            </div>
            <div className="flex items-end gap-2">
              <span
                className="font-extrabold text-xl tabular-nums leading-none"
                style={{
                  color: getDensityTier(stats.overall).color,
                  textShadow: `0 0 10px ${getDensityTier(stats.overall).glow}`,
                }}
              >
                {pctFmt(stats.overall)}
              </span>
              <TrendIcon curr={stats.overall} prev={prevStats.overall} size={13} />
            </div>
            {/* Mini progress bar */}
            <div className="mt-2 h-1 rounded-full" style={{ background: 'rgba(45,55,72,0.6)' }}>
              <div
                className="h-1 rounded-full transition-all duration-700"
                style={{
                  width: `${stats.overall * 100}%`,
                  background: `linear-gradient(90deg, ${getDensityTier(stats.overall).colorDim}, ${getDensityTier(stats.overall).color})`,
                  boxShadow: `0 0 6px ${getDensityTier(stats.overall).glow}`,
                }}
              />
            </div>
          </div>

          {/* Alerts */}
          <div
            className="rounded-xl p-3"
            style={{
              background: stats.alerts > 0 ? 'rgba(239,68,68,0.08)' : 'rgba(28,34,48,0.7)',
              border: stats.alerts > 0 ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(45,55,72,0.5)',
            }}
          >
            <div className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-1">
              Active Alerts
            </div>
            <div className="flex items-center gap-1.5">
              {stats.alerts > 0
                ? <AlertTriangle size={14} className="text-red-400" />
                : <CheckCircle2 size={14} className="text-secondary-500" />
              }
              <span
                className="font-extrabold text-xl tabular-nums leading-none"
                style={{ color: stats.alerts > 0 ? '#f87171' : '#00FF88' }}
              >
                {stats.alerts}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Zone Card ──────────────────────────────────────────────────────────── */
function ZoneCard({ id, section, isSelected, isOnRoute, isOrigin, onClick }) {
  const tier    = getDensityTier(section.occupancy)
  const cap     = SECTION_CAPACITIES[id]
  const current = Math.round(section.occupancy * cap)
  const pct     = (section.occupancy * 100).toFixed(0)

  // Bar width tracks occupancy within its quadrant (visual bucket)
  const barPct = (section.occupancy * 100).toFixed(1)

  return (
    <button
      onClick={() => onClick(id)}
      className="relative rounded-xl text-left transition-all duration-300 active:scale-95 w-full"
      style={{
        background: isSelected
          ? `linear-gradient(135deg, ${tier.bg.replace('0.10','0.20')}, ${tier.bg})`
          : tier.bg,
        border: `1px solid ${isSelected ? tier.color : tier.border}`,
        boxShadow: isSelected
          ? `0 0 0 1px ${tier.border}, 0 8px 24px ${tier.glow}, inset 0 1px 0 rgba(255,255,255,0.06)`
          : `inset 0 1px 0 rgba(255,255,255,0.04)`,
        padding: '10px 10px 8px',
      }}
    >
      {/* Route highlight ring */}
      {isOnRoute && !isOrigin && (
        <div
          className="absolute -inset-px rounded-xl pointer-events-none"
          style={{ border: '2px solid rgba(0,102,255,0.7)', boxShadow: '0 0 12px rgba(0,102,255,0.3)' }}
        />
      )}
      {isOrigin && (
        <div
          className="absolute -inset-px rounded-xl pointer-events-none"
          style={{ border: '2px solid rgba(0,255,136,0.8)', boxShadow: '0 0 12px rgba(0,255,136,0.4)' }}
        />
      )}

      {/* Alert pulse dot */}
      {section.alert && (
        <span
          className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
          style={{ background: '#EF4444', boxShadow: '0 0 6px rgba(239,68,68,0.8)', animation: 'live-blink 1.2s ease-in-out infinite' }}
        />
      )}

      {/* Section ID badge */}
      <div className="flex items-start justify-between gap-1 mb-1.5">
        <div
          className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-extrabold flex-shrink-0"
          style={{
            background: `linear-gradient(135deg, ${tier.colorDim}, ${tier.color})`,
            color: tier.tier === 'moderate' ? '#1a1200' : '#fff',
            boxShadow: `0 0 8px ${tier.glow}`,
          }}
        >
          {id}
        </div>
        {isOnRoute && (
          <MapPin size={10} style={{ color: isOrigin ? '#00FF88' : '#0066FF', flexShrink: 0, marginTop: 1 }} />
        )}
      </div>

      {/* Name */}
      <div className="text-[10px] font-semibold leading-tight mb-1.5 truncate" style={{ color: tier.textColor }}>
        {SECTION_NAMES[id]}
      </div>

      {/* Percentage */}
      <div
        className="text-base font-extrabold tabular-nums leading-none mb-1.5"
        style={{ color: tier.color, textShadow: `0 0 8px ${tier.glow}` }}
      >
        {pct}%
      </div>

      {/* Capacity text */}
      <div className="text-neutral-600 text-[9px] tabular-nums leading-none mb-2">
        {fmt(current)} / {fmt(cap)}
      </div>

      {/* Density bar */}
      <div className="h-1 rounded-full" style={{ background: 'rgba(0,0,0,0.4)' }}>
        <div
          className="h-1 rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${barPct}%`,
            background: `linear-gradient(90deg, ${tier.colorDim}, ${tier.color})`,
            boxShadow: `0 0 4px ${tier.glow}`,
          }}
        />
      </div>
    </button>
  )
}

/* ─── Route Panel ────────────────────────────────────────────────────────── */
function RoutePanel({ route, sections, onClose }) {
  const { path, cost } = route

  if (!path.length) return (
    <div
      className="rounded-2xl p-4 mb-4 flex items-center gap-3"
      style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}
    >
      <AlertTriangle size={16} className="text-red-400 flex-shrink-0" />
      <span className="text-red-300 text-sm">No clear route found. All paths congested.</span>
      <button onClick={onClose} className="ml-auto"><X size={14} className="text-neutral-500" /></button>
    </div>
  )

  return (
    <div
      className="rounded-2xl overflow-hidden mb-4 animate-slide-up"
      style={{
        background: 'linear-gradient(135deg, rgba(0,102,255,0.08), rgba(0,255,136,0.05))',
        border: '1px solid rgba(0,102,255,0.3)',
        boxShadow: '0 0 24px rgba(0,102,255,0.1)',
      }}
    >
      <div className="px-4 pt-3 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(0,102,255,0.2)', border: '1px solid rgba(0,102,255,0.4)' }}
          >
            <Navigation size={13} className="text-primary-400" />
          </div>
          <div>
            <div className="text-white font-bold text-sm">Smart Route</div>
            <div className="text-neutral-500 text-[10px]">Avoids high-density zones</div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
        >
          <X size={12} className="text-neutral-500" />
        </button>
      </div>

      {/* Path visualization */}
      <div className="px-4 pb-4">
        <div className="flex items-center gap-1 flex-wrap">
          {path.map((id, i) => {
            const tier = getDensityTier(sections[id]?.occupancy ?? 0)
            const isFirst = i === 0
            const isLast  = i === path.length - 1
            return (
              <div key={id} className="flex items-center gap-1">
                <div
                  className="flex flex-col items-center rounded-lg px-2.5 py-1.5 text-center"
                  style={{
                    background: isFirst
                      ? 'rgba(0,255,136,0.15)'
                      : isLast
                        ? 'rgba(0,102,255,0.15)'
                        : tier.bg,
                    border: `1px solid ${isFirst ? 'rgba(0,255,136,0.5)' : isLast ? 'rgba(0,102,255,0.5)' : tier.border}`,
                  }}
                >
                  <span
                    className="text-sm font-extrabold"
                    style={{ color: isFirst ? '#00FF88' : isLast ? '#0066FF' : tier.color }}
                  >
                    {id}
                  </span>
                  <span className="text-[9px] text-neutral-500">
                    {((sections[id]?.occupancy ?? 0) * 100).toFixed(0)}%
                  </span>
                </div>
                {i < path.length - 1 && (
                  <ChevronRight size={12} className="text-neutral-600 flex-shrink-0" />
                )}
              </div>
            )
          })}
        </div>

        {/* Route metadata */}
        <div className="flex gap-3 mt-3">
          <div
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs"
            style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.5)' }}
          >
            <MapPin size={11} className="text-primary-400" />
            <span className="text-neutral-300">{path.length} zones</span>
          </div>
          <div
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs"
            style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.5)' }}
          >
            <Zap size={11} className="text-secondary-400" />
            <span className="text-neutral-300">Score {cost}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Legend ─────────────────────────────────────────────────────────────── */
function Legend() {
  const tiers = [
    { label: '0–25%',   ...getDensityTier(0.1) },
    { label: '26–50%',  ...getDensityTier(0.4) },
    { label: '51–75%',  ...getDensityTier(0.65) },
    { label: '76–100%', ...getDensityTier(0.9) },
  ]
  return (
    <div className="flex gap-2 flex-wrap">
      {tiers.map(t => (
        <div key={t.tier} className="flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
            style={{ background: `linear-gradient(135deg, ${t.colorDim}, ${t.color})` }}
          />
          <span className="text-neutral-500 text-[10px] font-semibold">{t.label}</span>
        </div>
      ))}
    </div>
  )
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export default function CrowdHeatMap() {
  const [sections,     setSections]     = useState(buildInitialSections)
  const [prevSections, setPrevSections] = useState(null)
  const [tick,         setTick]         = useState(0)
  const [selected,     setSelected]     = useState(null)
  const [route,        setRoute]        = useState(null)
  const [routeDest,    setRouteDest]    = useState('E')
  const [isRouting,    setIsRouting]    = useState(false)
  const [isPaused,     setIsPaused]     = useState(false)
  const timerRef = useRef(null)

  // Simulation tick
  useEffect(() => {
    if (isPaused) return
    timerRef.current = setInterval(() => {
      setSections(prev => {
        setPrevSections(prev)
        return simulateTick(prev, tick, 'live')
      })
      setTick(t => t + 1)
    }, 3000)
    return () => clearInterval(timerRef.current)
  }, [isPaused, tick])

  const stats     = aggregateStats(sections)
  const prevStats = prevSections ? aggregateStats(prevSections) : stats

  const handleFindRoute = useCallback(() => {
    setIsRouting(true)
    setTimeout(() => {
      const result = findBestRoute(ROUTE_ORIGIN, routeDest, sections)
      setRoute(result)
      setIsRouting(false)
    }, 600)   // deliberate brief delay for "computing" feel
  }, [routeDest, sections])

  const handleZoneClick = useCallback((id) => {
    setSelected(prev => prev === id ? null : id)
  }, [])

  const routePath = route?.path ?? []

  return (
    <div className="flex flex-col h-full bg-surface-base">
      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-3 pt-4 pb-24">

        {/* Stats panel */}
        <StatsPanel stats={stats} prevStats={prevStats} tick={tick} />

        {/* Route panel */}
        {route && (
          <RoutePanel route={route} sections={sections} onClose={() => setRoute(null)} />
        )}

        {/* Section label + controls row */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-white font-bold text-sm leading-tight">Heat Map</h2>
            <Legend />
          </div>
          <button
            onClick={() => setIsPaused(p => !p)}
            className={[
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all duration-150',
              isPaused
                ? 'text-accent-400 border-accent-500/40 bg-accent-500/10'
                : 'text-neutral-500 border-[#2D3748] bg-surface-overlay',
            ].join(' ')}
          >
            <RefreshCw size={10} className={isPaused ? '' : 'animate-spin-slow'} />
            {isPaused ? 'Paused' : 'Live'}
          </button>
        </div>

        {/* Zone grid — 3 columns × 4 rows */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          {SECTION_IDS.map(id => (
            <ZoneCard
              key={id}
              id={id}
              section={sections[id]}
              isSelected={selected === id}
              isOnRoute={routePath.includes(id)}
              isOrigin={routePath[0] === id}
              onClick={handleZoneClick}
            />
          ))}
        </div>

        {/* Selected zone detail card */}
        {selected && (
          <div
            className="rounded-2xl p-4 mb-4 animate-slide-up"
            style={{
              background: 'rgba(22,27,34,0.9)',
              border: `1px solid ${getDensityTier(sections[selected].occupancy).border}`,
              boxShadow: `0 0 24px ${getDensityTier(sections[selected].occupancy).glow}`,
            }}
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="text-2xl font-extrabold"
                    style={{ color: getDensityTier(sections[selected].occupancy).color }}
                  >
                    Section {selected}
                  </span>
                  {sections[selected].alert && (
                    <span className="badge badge-danger text-[10px]">ALERT</span>
                  )}
                </div>
                <div className="text-neutral-400 text-sm">{SECTION_NAMES[selected]}</div>
              </div>
              <button onClick={() => setSelected(null)}>
                <X size={14} className="text-neutral-600 hover:text-neutral-400" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Occupancy', value: `${(sections[selected].occupancy * 100).toFixed(1)}%`, accent: getDensityTier(sections[selected].occupancy).color },
                { label: 'Present',   value: fmt(Math.round(sections[selected].occupancy * SECTION_CAPACITIES[selected])), accent: '#F1F5F9' },
                { label: 'Capacity',  value: fmt(SECTION_CAPACITIES[selected]), accent: '#64748B' },
              ].map(({ label, value, accent }) => (
                <div key={label}
                  className="rounded-xl p-2.5 text-center"
                  style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}
                >
                  <div className="text-[9px] text-neutral-500 font-semibold uppercase tracking-wider mb-1">{label}</div>
                  <div className="font-extrabold text-sm tabular-nums" style={{ color: accent }}>{value}</div>
                </div>
              ))}
            </div>

            {/* Full progress bar */}
            <div className="mt-3 h-2 rounded-full" style={{ background: 'rgba(45,55,72,0.5)' }}>
              <div
                className="h-2 rounded-full transition-all duration-700"
                style={{
                  width: `${sections[selected].occupancy * 100}%`,
                  background: `linear-gradient(90deg, ${getDensityTier(sections[selected].occupancy).colorDim}, ${getDensityTier(sections[selected].occupancy).color})`,
                  boxShadow: `0 0 8px ${getDensityTier(sections[selected].occupancy).glow}`,
                }}
              />
            </div>
          </div>
        )}

        {/* Find Best Route card */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(0,102,255,0.06) 0%, rgba(0,255,136,0.04) 100%)',
            border: '1px solid rgba(0,102,255,0.2)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
          }}
        >
          <div className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(0,102,255,0.2)', border: '1px solid rgba(0,102,255,0.35)' }}
              >
                <Navigation size={15} className="text-primary-400" />
              </div>
              <div>
                <div className="text-white font-bold text-sm">Smart Routing</div>
                <div className="text-neutral-500 text-[10px]">
                  From Section {ROUTE_ORIGIN} · Avoids congestion
                </div>
              </div>
            </div>

            {/* Destination picker */}
            <div className="mb-3">
              <div className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-2">
                Destination
              </div>
              <div className="flex gap-2 flex-wrap">
                {ROUTE_TARGETS.map(id => {
                  const tier = getDensityTier(sections[id]?.occupancy ?? 0)
                  return (
                    <button
                      key={id}
                      onClick={() => setRouteDest(id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 active:scale-95"
                      style={{
                        background: routeDest === id ? tier.bg : 'rgba(28,34,48,0.8)',
                        border: `1px solid ${routeDest === id ? tier.color : 'rgba(45,55,72,0.5)'}`,
                        color: routeDest === id ? tier.color : '#64748B',
                        boxShadow: routeDest === id ? `0 0 8px ${tier.glow}` : 'none',
                      }}
                    >
                      <span>{id}</span>
                      <span className="opacity-70">{((sections[id]?.occupancy ?? 0) * 100).toFixed(0)}%</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              onClick={handleFindRoute}
              disabled={isRouting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all duration-200 active:scale-98"
              style={{
                background: isRouting
                  ? 'rgba(0,102,255,0.1)'
                  : 'linear-gradient(135deg, #0066FF, #0052CC)',
                border: isRouting ? '1px solid rgba(0,102,255,0.3)' : '1px solid transparent',
                color: isRouting ? '#3385ff' : '#fff',
                boxShadow: isRouting ? 'none' : '0 0 16px rgba(0,102,255,0.3)',
              }}
            >
              {isRouting
                ? <><RefreshCw size={14} className="animate-spin" />Calculating…</>
                : <><Navigation size={14} />Find Best Route</>
              }
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
