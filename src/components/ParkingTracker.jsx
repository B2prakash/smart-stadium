import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Car, MapPin, Navigation, DollarSign, Clock,
  AlertTriangle, CheckCircle2, X, QrCode,
  ArrowUpDown, SlidersHorizontal, TrendingDown,
  Bus, Smartphone, RefreshCw, ChevronRight,
  Shield, Zap, ArrowRight,
} from 'lucide-react'

/* ─── Lot definitions ─────────────────────────────────────────────────────── */
const LOT_DEFS = [
  {
    id: 'lot-a', name: 'Lot A', shortName: 'A',
    gate: 'North Gate', capacity: 800, price: 20,
    distanceMi: 0.2, walkMins: 4,
    initAvailable: 498, fillRatePer30s: 4,
    color: '#00FF88', dim: '#00CC70',
    bg: 'rgba(0,255,136,0.10)', border: 'rgba(0,255,136,0.28)',
    directions: [
      'Exit the highway at Junction 14 (Stadium North)',
      'Follow Stadium Drive for 0.4 miles heading north',
      'Turn right into Lot A — follow the blue P signs',
      'Take any open row; attendant on Level 1',
      'Walk south 4 mins to the North Gate entrance',
    ],
  },
  {
    id: 'lot-b', name: 'Lot B', shortName: 'B',
    gate: 'South Gate', capacity: 650, price: 20,
    distanceMi: 0.3, walkMins: 6,
    initAvailable: 320, fillRatePer30s: 6,
    color: '#FFD600', dim: '#E6C000',
    bg: 'rgba(255,214,0,0.10)', border: 'rgba(255,214,0,0.28)',
    directions: [
      'Take Stadium Boulevard south from the ring road',
      'Lot B entrance is on your right past the pedestrian bridge',
      'Multi-storey — Levels 1–4 are open today',
      'Use the south pedestrian walkway, 6 min walk to South Gate',
    ],
  },
  {
    id: 'lot-c', name: 'Lot C', shortName: 'C',
    gate: 'East Gate', capacity: 500, price: 15,
    distanceMi: 0.5, walkMins: 10,
    initAvailable: 185, fillRatePer30s: 8,
    color: '#FF6B00', dim: '#FF5500',
    bg: 'rgba(255,107,0,0.10)', border: 'rgba(255,107,0,0.28)',
    directions: [
      'Approach via East Ring Road — follow orange P signage',
      'Turn left at the traffic lights onto East Parkway',
      'Lot C is the surface lot on your right (no barrier)',
      'Exit via the east footbridge — 10 min walk to East Gate',
    ],
  },
  {
    id: 'lot-d', name: 'Lot D', shortName: 'D',
    gate: 'West Gate', capacity: 400, price: 15,
    distanceMi: 0.4, walkMins: 8,
    initAvailable: 62, fillRatePer30s: 5,
    color: '#EF4444', dim: '#DC2626',
    bg: 'rgba(239,68,68,0.10)', border: 'rgba(239,68,68,0.28)',
    directions: [
      'From the west bypass take exit 9B toward Thunder Dome',
      'Follow West Gate Road — Lot D is on the left after 0.2 mi',
      'Spaces are numbered — any green-lit bay is free',
      'Take the underpass to West Gate, 8 min walk',
    ],
  },
  {
    id: 'vip', name: 'VIP Parking', shortName: 'VIP',
    gate: 'VIP Entrance', capacity: 200, price: 50,
    distanceMi: 0.1, walkMins: 2,
    initAvailable: 147, fillRatePer30s: 1,
    color: '#FFD600', dim: '#E6C000',
    bg: 'rgba(255,214,0,0.12)', border: 'rgba(255,214,0,0.35)',
    directions: [
      'VIP pass required — present at barrier on arrival',
      'Follow gold VIP signage from Junction 14',
      'Dedicated lane on the right side of Stadium Drive',
      'Valet available at the VIP entrance — 2 min walk',
    ],
  },
]

/* ─── Pure helpers ────────────────────────────────────────────────────────── */
function fillPct(avail, cap) { return ((cap - avail) / cap) * 100 }

function fillTier(pct) {
  if (pct <= 50)  return { label: 'Available',   color: '#00FF88', dim: '#00CC70', bg: 'rgba(0,255,136,0.10)',  border: 'rgba(0,255,136,0.28)',  badge: null            }
  if (pct <= 80)  return { label: 'Filling Up',  color: '#FFD600', dim: '#E6C000', bg: 'rgba(255,214,0,0.10)',  border: 'rgba(255,214,0,0.28)',  badge: null            }
  if (pct <= 95)  return { label: 'Nearly Full', color: '#FF6B00', dim: '#FF5500', bg: 'rgba(255,107,0,0.12)',  border: 'rgba(255,107,0,0.32)',  badge: 'ALMOST FULL'   }
  return            { label: 'Full',          color: '#EF4444', dim: '#DC2626', bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.35)',  badge: 'FULL'          }
}

function minutesUntilFull(avail, ratePer30s) {
  if (ratePer30s <= 0 || avail <= 0) return null
  const ratePerMin = ratePer30s * 2
  return Math.round(avail / ratePerMin)
}

function passId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return 'LP-' + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

function spaceNumber(lotId, avail) {
  const prefix = { 'lot-a':'A','lot-b':'B','lot-c':'C','lot-d':'D','vip':'V' }[lotId] ?? 'X'
  const num = Math.floor(Math.random() * avail) + 1
  return `${prefix}-${String(num).padStart(3,'0')}`
}

function seededNoise(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/* ─── Canvas QR code ──────────────────────────────────────────────────────── */
function ParkingQR({ passCode, color, size = 96 }) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return
    const ctx = canvas.getContext('2d')
    const cell = 8, cols = Math.floor(size / cell)
    ctx.clearRect(0, 0, size, size)
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        const ch   = passCode.charCodeAt((r * cols + c) % passCode.length)
        const on   = ((ch ^ (r * 7 + c * 13)) % 3) !== 0
        const corner = (r < 2 && c < 2) || (r < 2 && c > cols - 3) || (r > cols - 3 && c < 2)
        if (on || corner) {
          ctx.fillStyle = corner ? color : 'rgba(255,255,255,0.82)'
          ctx.fillRect(c * cell, r * cell, cell - 1, cell - 1)
        }
      }
    }
    // Center "P" logo
    ctx.fillStyle = color
    ctx.font = 'bold 14px system-ui'
    ctx.textAlign = 'middle'
    const mid = Math.floor(cols / 2) * cell
    ctx.fillRect(mid - 7, mid - 7, 14, 14)
    ctx.fillStyle = '#0D1117'
    ctx.textAlign = 'center'
    ctx.fillText('P', mid, mid + 5)
  }, [passCode, color, size])
  return <canvas ref={ref} width={size} height={size} className="rounded-lg" style={{ imageRendering: 'pixelated' }} />
}

/* ─── Summary bar ─────────────────────────────────────────────────────────── */
function SummaryBar({ spacesMap, tick }) {
  const totalAvail = LOT_DEFS.reduce((s, l) => s + spacesMap[l.id], 0)
  const totalCap   = LOT_DEFS.reduce((s, l) => s + l.capacity, 0)
  const fullLots   = LOT_DEFS.filter(l => fillPct(spacesMap[l.id], l.capacity) >= 96).length
  const cheapest   = [...LOT_DEFS]
    .filter(l => spacesMap[l.id] > 0)
    .sort((a, b) => a.price - b.price)[0]

  return (
    <div
      className="rounded-2xl overflow-hidden mb-4"
      style={{ background: 'linear-gradient(135deg,#0D1117 0%,#0a1628 60%,#0D1117 100%)', border: '1px solid rgba(0,102,255,0.2)', boxShadow: '0 0 40px rgba(0,102,255,0.07), inset 0 1px 0 rgba(255,255,255,0.04)' }}
    >
      <div className="h-0.5" style={{ background: 'linear-gradient(90deg,#0066FF,#00FF88,#FF6B00,#FFD600)' }} />
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(0,102,255,0.18)', border: '1px solid rgba(0,102,255,0.3)' }}>
              <Car size={13} className="text-primary-400" />
            </div>
            <span className="text-white font-bold text-sm">Parking Overview</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="live-dot text-[10px]">LIVE</span>
            <span className="text-neutral-600 text-[10px] tabular-nums">· tick {tick}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl p-3" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}>
            <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wider mb-1">Spaces Available</div>
            <div className="text-white font-extrabold text-xl tabular-nums leading-none">{totalAvail.toLocaleString()}</div>
            <div className="text-neutral-600 text-[9px] mt-0.5">of {totalCap.toLocaleString()} total</div>
          </div>
          <div className="rounded-xl p-3" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}>
            <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wider mb-1">Lots Full / At Risk</div>
            <div className="font-extrabold text-xl tabular-nums leading-none" style={{ color: fullLots > 0 ? '#f87171' : '#00FF88' }}>
              {fullLots} <span className="text-sm font-semibold text-neutral-500">/ {LOT_DEFS.length}</span>
            </div>
          </div>
          <div className="rounded-xl p-3" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}>
            <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wider mb-1">Cheapest Available</div>
            <div className="font-extrabold text-sm leading-none" style={{ color: '#00FF88' }}>
              {cheapest ? `${cheapest.name} · $${cheapest.price}` : 'All Full'}
            </div>
          </div>
          <div className="rounded-xl p-3" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}>
            <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wider mb-1">Closest Available</div>
            <div className="font-extrabold text-sm leading-none text-primary-400">
              {LOT_DEFS.filter(l => spacesMap[l.id] > 0).sort((a,b) => a.distanceMi - b.distanceMi)[0]?.name ?? '—'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Alert banner ────────────────────────────────────────────────────────── */
function AlertBanner({ lots, spacesMap, dismissed, onDismiss }) {
  const nearFull = lots.filter(l => {
    const pct = fillPct(spacesMap[l.id], l.capacity)
    return pct >= 85 && pct < 96 && !dismissed.has(l.id)
  })
  if (!nearFull.length) return null
  const lot = nearFull[0]
  const pct = fillPct(spacesMap[lot.id], lot.capacity)
  return (
    <div
      className="rounded-2xl flex items-start gap-3 px-4 py-3 mb-3 animate-slide-up"
      style={{ background: 'rgba(255,107,0,0.10)', border: '1px solid rgba(255,107,0,0.35)', boxShadow: '0 0 16px rgba(255,107,0,0.08)' }}
    >
      <AlertTriangle size={14} style={{ color: '#FF6B00', flexShrink: 0, marginTop: 1 }} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold" style={{ color: '#ff9633' }}>
          {lot.name} is {pct.toFixed(0)}% full — reserve now before it's gone
        </div>
        <div className="text-neutral-500 text-[10px] mt-0.5">
          {spacesMap[lot.id]} spaces left · filling at ~{lot.fillRatePer30s * 2} spots/min
        </div>
      </div>
      <button onClick={() => onDismiss(lot.id)} className="flex-shrink-0 hover:opacity-70 transition-opacity">
        <X size={13} className="text-neutral-500" />
      </button>
    </div>
  )
}

/* ─── Alternatives card ───────────────────────────────────────────────────── */
function AlternativesCard() {
  return (
    <div
      className="rounded-2xl p-4 mt-3 animate-fade-scale"
      style={{ background: 'linear-gradient(135deg,rgba(0,102,255,0.07),rgba(22,27,34,0.97))', border: '1px solid rgba(0,102,255,0.22)' }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(0,102,255,0.18)', border: '1px solid rgba(0,102,255,0.3)' }}>
          <Zap size={12} className="text-primary-400" />
        </div>
        <span className="text-white font-bold text-sm">Parking Alternatives</span>
      </div>
      <div className="flex flex-col gap-2">
        {[
          { Icon: Bus,        color: '#00FF88', title: 'Park & Ride',          sub: 'Free shuttle from City Centre every 10 mins' },
          { Icon: Smartphone, color: '#A855F7', title: 'Rideshare Drop-off',   sub: 'Uber / Lyft drop-off zone at Gate 3 — no parking needed' },
          { Icon: Navigation, color: '#0066FF', title: 'Street Parking',       sub: 'Free on Elm Ave (0.7mi) and Park Road (0.9mi)' },
        ].map(({ Icon, color, title, sub }) => (
          <div key={title} className="flex items-center gap-3 rounded-xl p-3" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}15`, border: `1px solid ${color}35` }}>
              <Icon size={14} style={{ color }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-xs font-bold leading-tight">{title}</div>
              <div className="text-neutral-500 text-[10px] mt-0.5 leading-snug">{sub}</div>
            </div>
            <ChevronRight size={12} className="text-neutral-600 flex-shrink-0" />
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── Lot card ────────────────────────────────────────────────────────────── */
function LotCard({ lot, available, prevAvailable, hasReservation, onReserve, onDirections }) {
  const pct      = fillPct(available, lot.capacity)
  const tier     = fillTier(pct)
  const isFull   = pct >= 100
  const fillRate = Math.max(0, (prevAvailable - available) * 2)  // per-min rate
  const minsLeft = minutesUntilFull(available, lot.fillRatePer30s)
  const isVip    = lot.id === 'vip'

  return (
    <div
      className="rounded-2xl overflow-hidden transition-all duration-300"
      style={{
        background: hasReservation ? `linear-gradient(135deg,${tier.bg.replace('0.10','0.18')},rgba(22,27,34,0.97))` : 'rgba(22,27,34,0.95)',
        border: `1px solid ${hasReservation ? tier.color : tier.border}`,
        boxShadow: hasReservation ? `0 0 20px ${tier.bg.replace('0.10','0.15')}, inset 0 1px 0 rgba(255,255,255,0.05)` : 'inset 0 1px 0 rgba(255,255,255,0.03)',
      }}
    >
      {/* Fill bar */}
      <div className="h-1" style={{ background: 'rgba(45,55,72,0.4)' }}>
        <div
          className="h-1 transition-all duration-1000"
          style={{ width: `${Math.min(100, pct)}%`, background: `linear-gradient(90deg,${tier.dim},${tier.color})`, boxShadow: pct > 80 ? `0 0 6px ${tier.color}66` : 'none' }}
        />
      </div>

      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-extrabold text-sm"
              style={{ background: tier.bg, border: `1px solid ${tier.border}`, color: tier.color }}
            >
              {isVip ? '⭐' : `P${lot.shortName}`}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-white font-extrabold text-sm leading-tight">{lot.name}</span>
                {tier.badge && (
                  <span
                    className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full"
                    style={{ background: tier.bg, color: tier.color, border: `1px solid ${tier.border}`, animation: pct >= 96 ? 'live-blink 1.2s ease-in-out infinite' : 'none' }}
                  >
                    {tier.badge}
                  </span>
                )}
                {hasReservation && (
                  <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(0,255,136,0.12)', color: '#00FF88', border: '1px solid rgba(0,255,136,0.3)' }}>
                    ✓ RESERVED
                  </span>
                )}
              </div>
              <div className="text-neutral-500 text-[10px] mt-0.5 flex items-center gap-1">
                <MapPin size={9} />
                {lot.gate}
              </div>
            </div>
          </div>
          {/* Status dot */}
          <div
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg flex-shrink-0"
            style={{ background: tier.bg, border: `1px solid ${tier.border}` }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: tier.color, boxShadow: `0 0 4px ${tier.color}`, animation: pct < 50 ? 'live-blink 2s ease-in-out infinite' : 'none' }} />
            <span className="text-[10px] font-bold" style={{ color: tier.color }}>{tier.label}</span>
          </div>
        </div>

        {/* Availability progress */}
        <div className="mb-3">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-neutral-300 text-xs font-bold tabular-nums">
              {available.toLocaleString()} <span className="text-neutral-500 font-normal">/ {lot.capacity.toLocaleString()} spaces</span>
            </span>
            <span className="text-neutral-600 text-[10px] tabular-nums font-semibold">{pct.toFixed(0)}% full</span>
          </div>
          <div className="h-2 rounded-full" style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.3)' }}>
            <div
              className="h-2 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${Math.min(100, pct)}%`, background: `linear-gradient(90deg,${tier.dim},${tier.color})`, boxShadow: pct > 80 ? `0 0 8px ${tier.color}55` : 'none' }}
            />
          </div>
        </div>

        {/* Fill rate + time to full */}
        {!isFull && fillRate > 0 && (
          <div className="flex gap-2 mb-3">
            <div className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-semibold" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)', color: '#64748B' }}>
              <TrendingDown size={10} style={{ color: tier.color }} />
              <span style={{ color: tier.color }}>{fillRate}</span> spots/min
            </div>
            {minsLeft !== null && minsLeft > 0 && (
              <div className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-semibold" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)', color: '#64748B' }}>
                <Clock size={10} style={{ color: tier.color }} />
                Full in <span style={{ color: tier.color }}>{minsLeft > 60 ? `${Math.floor(minsLeft/60)}h ${minsLeft%60}m` : `${minsLeft}m`}</span>
              </div>
            )}
          </div>
        )}

        {/* Info row: price + distance */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          {[
            { Icon: DollarSign, label: 'Price',    value: `$${lot.price}`,           color: '#00FF88'     },
            { Icon: MapPin,     label: 'Distance',  value: `${lot.distanceMi}mi`,     color: '#3385ff'     },
            { Icon: Clock,      label: 'Walk',      value: `~${lot.walkMins} min`,    color: '#64748B'     },
          ].map(({ Icon, label, value, color }) => (
            <div key={label} className="rounded-xl p-2 text-center" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}>
              <Icon size={11} style={{ color, margin: '0 auto 3px' }} />
              <div className="text-[9px] text-neutral-600 font-semibold uppercase tracking-wide">{label}</div>
              <div className="text-white text-xs font-bold tabular-nums">{value}</div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={() => onDirections(lot)}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 active:scale-95 flex-1"
            style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.5)', color: '#94A3B8' }}
          >
            <Navigation size={12} />
            Directions
          </button>
          {!hasReservation ? (
            <button
              onClick={() => onReserve(lot)}
              disabled={isFull}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 active:scale-95 flex-1 disabled:opacity-40 disabled:pointer-events-none"
              style={{
                background: isFull ? 'rgba(45,55,72,0.4)' : `linear-gradient(135deg,${tier.dim},${tier.color})`,
                color:      isFull ? '#64748B' : tier.color === '#FFD600' ? '#1a1200' : '#fff',
                border:     isFull ? '1px solid rgba(45,55,72,0.4)' : '1px solid transparent',
                boxShadow:  isFull ? 'none' : `0 0 12px ${tier.bg}`,
              }}
            >
              {isFull ? <><X size={12} />Full</> : <><Car size={12} />Reserve Spot</>}
            </button>
          ) : (
            <button
              onClick={() => onReserve(lot)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 flex-1"
              style={{ background: 'rgba(0,255,136,0.12)', border: '1px solid rgba(0,255,136,0.35)', color: '#00FF88' }}
            >
              <QrCode size={12} />
              View Pass
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ─── Bottom drawer shell ─────────────────────────────────────────────────── */
function Drawer({ open, title, onClose, children }) {
  return (
    <>
      <div
        className="fixed inset-0 z-40 transition-opacity duration-300"
        style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: open ? 'blur(3px)' : 'none', opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none' }}
        onClick={onClose}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl overflow-hidden transition-transform duration-300"
        style={{ maxWidth: 512, margin: '0 auto', maxHeight: '88vh', background: '#0D1117', border: '1px solid rgba(45,55,72,0.6)', boxShadow: '0 -20px 60px rgba(0,0,0,0.6)', transform: open ? 'translateY(0)' : 'translateY(100%)' }}
      >
        <div className="flex-shrink-0 flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#1C2230]">
          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-[#2D3748]" />
          <span className="text-white font-bold text-sm pt-1">{title}</span>
          <button onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors">
            <X size={14} className="text-neutral-500" />
          </button>
        </div>
        <div className="overflow-y-auto" style={{ maxHeight: 'calc(88vh - 56px)' }}>
          {children}
        </div>
      </div>
    </>
  )
}

/* ─── Directions sheet content ────────────────────────────────────────────── */
function DirectionsContent({ lot }) {
  if (!lot) return null
  return (
    <div className="p-4">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm" style={{ background: 'rgba(0,102,255,0.15)', border: '1px solid rgba(0,102,255,0.3)', color: '#3385ff' }}>
          {lot.id === 'vip' ? '⭐' : `P${lot.shortName}`}
        </div>
        <div>
          <div className="text-white font-bold text-sm">{lot.name}</div>
          <div className="text-neutral-500 text-[10px]">{lot.gate} · {lot.distanceMi}mi from entrance</div>
        </div>
      </div>
      <div className="relative">
        <div className="absolute left-[17px] top-4 bottom-2 w-px" style={{ background: 'linear-gradient(180deg,rgba(0,102,255,0.4),rgba(0,255,136,0.2),transparent)' }} />
        <div className="flex flex-col gap-4">
          {lot.directions.map((step, i) => {
            const isLast = i === lot.directions.length - 1
            return (
              <div key={i} className="flex items-start gap-3 animate-slide-right" style={{ animationDelay: `${i * 60}ms` }}>
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 relative z-10 font-bold text-xs"
                  style={{ background: isLast ? 'rgba(0,255,136,0.15)' : 'rgba(0,102,255,0.15)', border: `1px solid ${isLast ? 'rgba(0,255,136,0.4)' : 'rgba(0,102,255,0.35)'}`, color: isLast ? '#00FF88' : '#3385ff' }}
                >
                  {isLast ? '🏁' : i + 1}
                </div>
                <p className="text-sm pt-2 leading-snug flex-1" style={{ color: isLast ? '#00FF88' : '#CBD5E1' }}>{step}</p>
              </div>
            )
          })}
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <div className="flex-1 rounded-xl p-3 text-center" style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.4)' }}>
          <div className="text-neutral-500 text-[9px] uppercase tracking-wider mb-1">Walk time</div>
          <div className="text-white font-bold text-sm">~{lot.walkMins} mins</div>
        </div>
        <div className="flex-1 rounded-xl p-3 text-center" style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.4)' }}>
          <div className="text-neutral-500 text-[9px] uppercase tracking-wider mb-1">Distance</div>
          <div className="text-white font-bold text-sm">{lot.distanceMi} mi</div>
        </div>
        <div className="flex-1 rounded-xl p-3 text-center" style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.4)' }}>
          <div className="text-neutral-500 text-[9px] uppercase tracking-wider mb-1">Price</div>
          <div className="font-bold text-sm" style={{ color: '#00FF88' }}>${lot.price}</div>
        </div>
      </div>
    </div>
  )
}

/* ─── Reservation sheet content ───────────────────────────────────────────── */
function ReservationContent({ lot, available, existing, onConfirm, onClose }) {
  const [step, setStep] = useState(existing ? 'pass' : 'confirm')

  if (!lot) return null
  const tier = fillTier(fillPct(available, lot.capacity))

  if (step === 'confirm') {
    return (
      <div className="p-4 flex flex-col gap-4 animate-fade-scale">
        <div
          className="rounded-2xl p-4"
          style={{ background: `linear-gradient(135deg,${tier.bg},rgba(22,27,34,0.97))`, border: `1px solid ${tier.border}` }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-base" style={{ background: tier.bg, border: `1px solid ${tier.border}`, color: tier.color }}>
              {lot.id === 'vip' ? '⭐' : `P${lot.shortName}`}
            </div>
            <div>
              <div className="text-white font-extrabold text-base">{lot.name}</div>
              <div className="text-neutral-400 text-xs">{lot.gate}</div>
            </div>
          </div>
          {[
            { label: 'Price',     value: `$${lot.price}`, color: '#00FF88' },
            { label: 'Distance',  value: `${lot.distanceMi}mi to entrance`, color: '#94A3B8' },
            { label: 'Walk',      value: `~${lot.walkMins} min walk`, color: '#94A3B8' },
            { label: 'Available', value: `${available.toLocaleString()} of ${lot.capacity} spaces`, color: tier.color },
          ].map(row => (
            <div key={row.label} className="flex justify-between py-1.5 border-b border-[#1C2230] last:border-0">
              <span className="text-neutral-500 text-xs">{row.label}</span>
              <span className="text-xs font-bold tabular-nums" style={{ color: row.color }}>{row.value}</span>
            </div>
          ))}
        </div>
        <p className="text-neutral-500 text-xs text-center">Reservations are held for 30 minutes. No charge until you arrive.</p>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl text-sm font-semibold text-neutral-400 border border-[#2D3748] bg-surface-overlay hover:border-[#475569] transition-all">
            Cancel
          </button>
          <button
            onClick={() => { onConfirm(lot); setStep('pass') }}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all active:scale-98"
            style={{ background: `linear-gradient(135deg,${tier.dim},${tier.color})`, color: tier.color === '#FFD600' ? '#1a1200' : '#fff', boxShadow: `0 0 14px ${tier.bg}` }}
          >
            <CheckCircle2 size={14} />
            Confirm Reservation
          </button>
        </div>
      </div>
    )
  }

  // Pass screen
  const pass = existing
  if (!pass) return null
  const passColor = lot.id === 'vip' ? '#FFD600' : tier.color

  return (
    <div className="p-4 animate-fade-scale">
      <div
        className="rounded-2xl overflow-hidden mb-4"
        style={{ background: `linear-gradient(135deg,rgba(22,27,34,0.98),rgba(28,34,48,0.98))`, border: `1px solid ${passColor}`, boxShadow: `0 0 28px ${passColor}22, inset 0 1px 0 rgba(255,255,255,0.05)` }}
      >
        <div className="h-1" style={{ background: `linear-gradient(90deg,${tier.dim},${passColor})` }} />
        <div className="p-5">
          {/* Pass header */}
          <div className="flex items-start justify-between mb-5">
            <div>
              <div className="text-neutral-500 text-[9px] font-bold uppercase tracking-widest mb-1">Parking Pass</div>
              <div className="font-mono font-extrabold text-lg" style={{ color: passColor, textShadow: `0 0 12px ${passColor}55` }}>
                {pass.passCode}
              </div>
            </div>
            <div className="text-right">
              <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wide">Space</div>
              <div className="font-extrabold text-base" style={{ color: passColor }}>{pass.spaceNo}</div>
            </div>
          </div>

          {/* QR + details */}
          <div className="flex items-start gap-4 mb-4">
            <ParkingQR passCode={pass.passCode} color={passColor} />
            <div className="flex-1 flex flex-col gap-2">
              {[
                { label: 'Lot',      value: lot.name },
                { label: 'Gate',     value: lot.gate },
                { label: 'Price',    value: `$${lot.price}` },
                { label: 'Expires',  value: '30 minutes' },
              ].map(row => (
                <div key={row.label}>
                  <div className="text-neutral-600 text-[9px] font-semibold uppercase tracking-wide">{row.label}</div>
                  <div className="text-white text-xs font-bold">{row.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Confirmed badge */}
          <div
            className="flex items-center justify-center gap-2 rounded-xl py-2"
            style={{ background: 'rgba(0,255,136,0.08)', border: '1px solid rgba(0,255,136,0.25)' }}
          >
            <CheckCircle2 size={13} className="text-secondary-400" />
            <span className="text-secondary-400 text-xs font-bold">Reservation Confirmed</span>
          </div>
        </div>
      </div>
      <button onClick={onClose} className="w-full py-3 rounded-xl font-bold text-sm text-white transition-all" style={{ background: 'linear-gradient(135deg,#0066FF,#0052CC)', boxShadow: '0 0 12px rgba(0,102,255,0.25)' }}>
        Done
      </button>
    </div>
  )
}

/* ─── Main component ──────────────────────────────────────────────────────── */
export default function ParkingTracker() {
  // Spaces state: id → available count
  const [spacesMap, setSpacesMap] = useState(() =>
    Object.fromEntries(LOT_DEFS.map(l => [l.id, l.initAvailable]))
  )
  const [prevSpacesMap, setPrevSpacesMap] = useState(() =>
    Object.fromEntries(LOT_DEFS.map(l => [l.id, l.initAvailable]))
  )
  const [tick,          setTick]          = useState(0)
  const [sortBy,        setSortBy]        = useState('distance')    // distance | price | available
  const [filterAvail,   setFilterAvail]   = useState(false)
  const [dismissed,     setDismissed]     = useState(new Set())
  const [reservations,  setReservations]  = useState({})           // lotId → { passCode, spaceNo }
  const [drawerMode,    setDrawerMode]    = useState(null)         // null | 'directions' | 'reserve'
  const [activeLot,     setActiveLot]     = useState(null)

  // 30-second simulation tick
  useEffect(() => {
    const interval = setInterval(() => {
      setSpacesMap(prev => {
        setPrevSpacesMap(prev)
        const next = {}
        for (const lot of LOT_DEFS) {
          if (reservations[lot.id]) { next[lot.id] = prev[lot.id]; continue }
          const base   = lot.fillRatePer30s
          const jitter = (seededNoise(tick * 17.3 + lot.id.charCodeAt(0)) - 0.35) * base * 1.2
          const change = Math.round(Math.max(0, base + jitter))
          next[lot.id] = Math.max(0, prev[lot.id] - change)
        }
        return next
      })
      setTick(t => t + 1)
    }, 30000)
    return () => clearInterval(interval)
  }, [tick, reservations])

  const handleDismissAlert = useCallback(id => setDismissed(s => new Set([...s, id])), [])

  const handleDirections = useCallback(lot => { setActiveLot(lot); setDrawerMode('directions') }, [])

  const handleReserve = useCallback(lot => { setActiveLot(lot); setDrawerMode('reserve') }, [])

  const handleConfirmReservation = useCallback(lot => {
    const code  = passId()
    const space = spaceNumber(lot.id, spacesMap[lot.id])
    setReservations(prev => ({ ...prev, [lot.id]: { passCode: code, spaceNo: space } }))
    // Decrement available
    setSpacesMap(prev => ({ ...prev, [lot.id]: Math.max(0, prev[lot.id] - 1) }))
  }, [spacesMap])

  // Sort + filter lots
  const visibleLots = [...LOT_DEFS]
    .filter(l => !filterAvail || spacesMap[l.id] > 0)
    .sort((a, b) => {
      if (sortBy === 'distance')  return a.distanceMi - b.distanceMi
      if (sortBy === 'price')     return a.price - b.price
      if (sortBy === 'available') return spacesMap[b.id] - spacesMap[a.id]
      return 0
    })

  const allFullOrNear = LOT_DEFS.filter(l => fillPct(spacesMap[l.id], l.capacity) >= 80).length >= 3

  return (
    <div className="flex flex-col h-full bg-surface-base">
      <div className="flex-1 overflow-y-auto px-3 pt-4 pb-28">

        <SummaryBar spacesMap={spacesMap} tick={tick} />

        {/* Controls */}
        <div className="flex gap-2 mb-3 items-center flex-wrap">
          <div className="flex gap-1 p-1 rounded-xl flex-1" style={{ background: 'rgba(22,27,34,0.9)', border: '1px solid rgba(45,55,72,0.4)' }}>
            {[
              { id: 'distance',  label: 'Distance' },
              { id: 'price',     label: 'Price'    },
              { id: 'available', label: 'Spaces'   },
            ].map(opt => (
              <button
                key={opt.id}
                onClick={() => setSortBy(opt.id)}
                className="flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-150"
                style={{
                  background: sortBy === opt.id ? 'rgba(0,102,255,0.2)' : 'transparent',
                  color:      sortBy === opt.id ? '#66a3ff' : '#475569',
                  border:     sortBy === opt.id ? '1px solid rgba(0,102,255,0.35)' : '1px solid transparent',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setFilterAvail(p => !p)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-bold transition-all"
            style={{
              background: filterAvail ? 'rgba(0,255,136,0.12)' : 'rgba(22,27,34,0.9)',
              border:     filterAvail ? '1px solid rgba(0,255,136,0.35)' : '1px solid rgba(45,55,72,0.4)',
              color:      filterAvail ? '#00FF88' : '#64748B',
            }}
          >
            <SlidersHorizontal size={11} />
            Available only
          </button>
        </div>

        {/* Alert */}
        <AlertBanner lots={LOT_DEFS} spacesMap={spacesMap} dismissed={dismissed} onDismiss={handleDismissAlert} />

        {/* Lot cards */}
        <div className="flex flex-col gap-3">
          {visibleLots.map((lot, i) => (
            <div key={lot.id} className="animate-slide-up" style={{ animationDelay: `${i * 60}ms` }}>
              <LotCard
                lot={lot}
                available={spacesMap[lot.id]}
                prevAvailable={prevSpacesMap[lot.id]}
                hasReservation={!!reservations[lot.id]}
                onReserve={handleReserve}
                onDirections={handleDirections}
              />
            </div>
          ))}
          {visibleLots.length === 0 && (
            <div className="text-center py-12 text-neutral-500">
              <Car size={28} className="mx-auto mb-3 opacity-40" />
              <p className="font-semibold text-sm">All lots full</p>
              <p className="text-xs mt-1">Check alternatives below</p>
            </div>
          )}
        </div>

        {/* Alternatives */}
        {allFullOrNear && <AlternativesCard />}
      </div>

      {/* Directions drawer */}
      <Drawer open={drawerMode === 'directions'} title={`Directions — ${activeLot?.name ?? ''}`} onClose={() => setDrawerMode(null)}>
        <DirectionsContent lot={activeLot} />
      </Drawer>

      {/* Reservation drawer */}
      <Drawer
        open={drawerMode === 'reserve'}
        title={reservations[activeLot?.id] ? 'Your Parking Pass' : `Reserve — ${activeLot?.name ?? ''}`}
        onClose={() => setDrawerMode(null)}
      >
        {activeLot && (
          <ReservationContent
            lot={activeLot}
            available={spacesMap[activeLot.id]}
            existing={reservations[activeLot.id] ?? null}
            onConfirm={handleConfirmReservation}
            onClose={() => setDrawerMode(null)}
          />
        )}
      </Drawer>
    </div>
  )
}
