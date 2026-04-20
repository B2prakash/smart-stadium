import { useState, useEffect, useRef, useCallback, useReducer } from 'react'
import {
  UtensilsCrossed, ShowerHead, ShoppingBag, Star, Clock,
  Users, QrCode, LogOut, CheckCircle2, AlertTriangle,
  ChevronRight, Zap, Bell, X, RefreshCw, TrendingDown,
} from 'lucide-react'
import {
  estimateWaitSeconds, formatWait, advanceQueue,
  queueStatus, statusStyle, generateTicketCode, getNotificationCopy,
} from '../utils/queueAlgorithms'

/* ─── Location definitions ──────────────────────────────────────────────── */
const LOCATIONS = [
  {
    id: 'food-alpha',
    name:            'Food Court Alpha',
    zone:            'Block A · Level 1',
    Icon:            UtensilsCrossed,
    capacity:        15,
    avgServiceSecs:  180,  // 3 min
    initLength:      9,
    accentColor:     '#FF6B00',
    accentDim:       '#FF5500',
    accentBg:        'rgba(255,107,0,0.10)',
    accentBorder:    'rgba(255,107,0,0.28)',
  },
  {
    id: 'food-beta',
    name:            'Food Court Beta',
    zone:            'Block B · Level 2',
    Icon:            UtensilsCrossed,
    capacity:        20,
    avgServiceSecs:  150,  // 2.5 min
    initLength:      6,
    accentColor:     '#FF6B00',
    accentDim:       '#FF5500',
    accentBg:        'rgba(255,107,0,0.10)',
    accentBorder:    'rgba(255,107,0,0.28)',
  },
  {
    id: 'restrooms',
    name:            'Main Restrooms',
    zone:            'Concourse · All Levels',
    Icon:            ShowerHead,
    capacity:        30,
    avgServiceSecs:  60,   // 1 min
    initLength:      14,
    accentColor:     '#0066FF',
    accentDim:       '#0052CC',
    accentBg:        'rgba(0,102,255,0.10)',
    accentBorder:    'rgba(0,102,255,0.28)',
  },
  {
    id: 'merch',
    name:            'Merchandise Store',
    zone:            'Main Concourse',
    Icon:            ShoppingBag,
    capacity:        12,
    avgServiceSecs:  300,  // 5 min
    initLength:      7,
    accentColor:     '#A855F7',
    accentDim:       '#9333EA',
    accentBg:        'rgba(168,85,247,0.10)',
    accentBorder:    'rgba(168,85,247,0.28)',
  },
  {
    id: 'vip',
    name:            'VIP Lounge',
    zone:            'Level 3 · East Wing',
    Icon:            Star,
    capacity:        8,
    avgServiceSecs:  240,  // 4 min
    initLength:      3,
    accentColor:     '#FFD600',
    accentDim:       '#E6C000',
    accentBg:        'rgba(255,214,0,0.10)',
    accentBorder:    'rgba(255,214,0,0.28)',
  },
]

/* ─── Initial state builder ─────────────────────────────────────────────── */
function buildInitialQueues() {
  return Object.fromEntries(
    LOCATIONS.map(loc => [
      loc.id,
      { id: loc.id, length: loc.initLength, capacity: loc.capacity, avgServiceSecs: loc.avgServiceSecs },
    ])
  )
}

/* ─── Queue reducer ─────────────────────────────────────────────────────── */
function queuesReducer(state, action) {
  switch (action.type) {
    case 'TICK': {
      const updated = {}
      for (const [id, q] of Object.entries(state.queues)) {
        const result = advanceQueue(q, action.tick)
        updated[id]  = { ...q, length: result.length, _lastEvent: result.event }
      }
      return { ...state, queues: updated, tick: action.tick }
    }

    case 'JOIN': {
      const q       = state.queues[action.locationId]
      const position = q.length + 1
      const ticket   = generateTicketCode(action.locationId)
      const waitSecs = estimateWaitSeconds(position, q.avgServiceSecs, q.length, q.capacity, state.tick)
      return {
        ...state,
        queues:    { ...state.queues, [action.locationId]: { ...q, length: q.length + 1 } },
        myQueues:  {
          ...state.myQueues,
          [action.locationId]: {
            position,
            ticket,
            joinedAt:  Date.now(),
            waitSecs,
            notified:  [],
          },
        },
      }
    }

    case 'LEAVE':
      return {
        ...state,
        queues: {
          ...state.queues,
          [action.locationId]: {
            ...state.queues[action.locationId],
            length: Math.max(0, state.queues[action.locationId].length - 1),
          },
        },
        myQueues: Object.fromEntries(
          Object.entries(state.myQueues).filter(([k]) => k !== action.locationId)
        ),
      }

    case 'ADVANCE_MY_POSITIONS': {
      const updated = {}
      for (const [id, entry] of Object.entries(state.myQueues)) {
        const q          = state.queues[id]
        const newPos     = Math.max(0, entry.position - action.advances[id])
        const waitSecs   = estimateWaitSeconds(newPos, q.avgServiceSecs, q.length, q.capacity, state.tick)
        updated[id]      = { ...entry, position: newPos, waitSecs }
      }
      return { ...state, myQueues: updated }
    }

    case 'MARK_NOTIFIED': {
      const entry = state.myQueues[action.locationId]
      if (!entry) return state
      return {
        ...state,
        myQueues: {
          ...state.myQueues,
          [action.locationId]: { ...entry, notified: [...entry.notified, action.event] },
        },
      }
    }

    default:
      return state
  }
}

/* ─── QR Code canvas ────────────────────────────────────────────────────── */
function QrCodeDisplay({ code, accentColor }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx    = canvas.getContext('2d')
    const size   = 80
    const cell   = 8
    const cols   = Math.floor(size / cell)

    ctx.clearRect(0, 0, size, size)

    // Deterministic "QR-ish" pattern derived from ticket code chars
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        const charCode = code.charCodeAt((r * cols + c) % code.length)
        const on       = (charCode ^ (r * 7 + c * 13)) % 3 !== 0

        // Corner finder patterns always filled
        const inCorner = (r < 2 && c < 2) || (r < 2 && c > cols - 3) || (r > cols - 3 && c < 2)

        if (on || inCorner) {
          ctx.fillStyle = inCorner ? accentColor : 'rgba(255,255,255,0.85)'
          ctx.fillRect(c * cell, r * cell, cell - 1, cell - 1)
        }
      }
    }
  }, [code, accentColor])

  return (
    <canvas
      ref={canvasRef}
      width={80}
      height={80}
      className="rounded-lg"
      style={{ imageRendering: 'pixelated' }}
    />
  )
}

/* ─── Toast notification ────────────────────────────────────────────────── */
function Toast({ message, onDismiss }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 5000)
    return () => clearTimeout(t)
  }, [onDismiss])

  return (
    <div
      className="animate-slide-up flex items-start gap-3 px-4 py-3 rounded-2xl"
      style={{
        background: 'linear-gradient(135deg, rgba(0,255,136,0.12), rgba(0,102,255,0.08))',
        border:     '1px solid rgba(0,255,136,0.3)',
        boxShadow:  '0 8px 24px rgba(0,0,0,0.4), 0 0 0 1px rgba(0,255,136,0.15)',
      }}
    >
      <Bell size={14} className="text-secondary-400 mt-0.5 flex-shrink-0" />
      <p className="text-neutral-100 text-sm leading-snug flex-1">{message}</p>
      <button onClick={onDismiss} className="flex-shrink-0 mt-0.5 hover:opacity-70 transition-opacity">
        <X size={13} className="text-neutral-500" />
      </button>
    </div>
  )
}

/* ─── My Ticket card ────────────────────────────────────────────────────── */
function MyTicketCard({ locationId, entry, loc, onLeave }) {
  const { position, ticket, waitSecs } = entry
  const isServed = position === 0
  const isNext   = position === 1

  const ringColor = isServed ? '#00FF88' : isNext ? '#F59E0B' : loc.accentColor

  return (
    <div
      className="rounded-2xl overflow-hidden animate-fade-scale mb-3"
      style={{
        background: `linear-gradient(135deg, rgba(22,27,34,0.97), rgba(28,34,48,0.97))`,
        border:     `1px solid ${ringColor}`,
        boxShadow:  `0 0 28px rgba(${isServed ? '0,255,136' : isNext ? '245,158,11' : '0,102,255'},0.15), inset 0 1px 0 rgba(255,255,255,0.05)`,
      }}
    >
      {/* Status bar */}
      <div
        className="h-1"
        style={{ background: `linear-gradient(90deg, ${loc.accentDim}, ${ringColor})` }}
      />

      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: loc.accentBg, border: `1px solid ${loc.accentBorder}` }}
            >
              <loc.Icon size={16} style={{ color: loc.accentColor }} />
            </div>
            <div>
              <div className="text-white font-bold text-sm leading-tight">{loc.name}</div>
              <div className="text-neutral-500 text-[10px] mt-0.5">{loc.zone}</div>
            </div>
          </div>
          <button
            onClick={() => onLeave(locationId)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold
                       text-neutral-500 border border-[#2D3748] bg-surface-overlay
                       hover:border-red-500/40 hover:text-red-400 transition-all duration-150"
          >
            <LogOut size={10} />
            Leave
          </button>
        </div>

        {/* Main content: position + QR */}
        <div className="flex items-stretch gap-4">

          {/* Position display */}
          <div className="flex-1">
            {isServed ? (
              <div className="flex flex-col gap-1">
                <div
                  className="text-2xl font-extrabold animate-pulse-glow-green"
                  style={{ color: '#00FF88', textShadow: '0 0 16px rgba(0,255,136,0.5)' }}
                >
                  It's your turn!
                </div>
                <div className="text-neutral-400 text-xs">Step right up and you're good to go.</div>
              </div>
            ) : (
              <>
                <div className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-1">
                  Your position
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span
                    className="font-extrabold tabular-nums"
                    style={{
                      fontSize: '2.5rem',
                      lineHeight: 1,
                      color:  isNext ? '#F59E0B' : loc.accentColor,
                      textShadow: `0 0 16px ${isNext ? 'rgba(245,158,11,0.4)' : loc.accentBg}`,
                    }}
                  >
                    #{position}
                  </span>
                  <span className="text-neutral-500 text-sm">in line</span>
                </div>

                {/* Wait estimate */}
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold"
                  style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.5)', color: '#94A3B8' }}
                >
                  <Clock size={10} />
                  <span>~{formatWait(waitSecs)}</span>
                </div>

                {/* Progress dots */}
                <div className="flex gap-1 mt-3 flex-wrap">
                  {Array.from({ length: Math.min(position, 8) }).map((_, i) => (
                    <div
                      key={i}
                      className="w-2 h-2 rounded-full transition-all duration-500"
                      style={{
                        background: i === 0 ? loc.accentColor : 'rgba(45,55,72,0.8)',
                        boxShadow:  i === 0 ? `0 0 6px ${loc.accentColor}` : 'none',
                      }}
                    />
                  ))}
                  {position > 8 && (
                    <span className="text-neutral-600 text-[9px] leading-none self-center">+{position - 8}</span>
                  )}
                </div>
              </>
            )}
          </div>

          {/* QR code */}
          <div className="flex flex-col items-center gap-2 flex-shrink-0">
            <QrCodeDisplay code={ticket} accentColor={loc.accentColor} />
            <div
              className="font-mono text-[9px] font-bold tracking-widest px-2 py-0.5 rounded"
              style={{ background: 'rgba(28,34,48,0.8)', color: loc.accentColor }}
            >
              {ticket}
            </div>
          </div>
        </div>

        {/* Status banner for 'next' state */}
        {isNext && (
          <div
            className="mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 animate-pulse-glow-orange"
            style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)' }}
          >
            <Zap size={13} style={{ color: '#F59E0B', flexShrink: 0 }} />
            <span className="text-sm font-semibold" style={{ color: '#fbbf24' }}>
              You're up next — head over now!
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Queue Location Card ────────────────────────────────────────────────── */
function QueueCard({ loc, queue, myEntry, onJoin }) {
  const status   = queueStatus(queue.length, queue.capacity)
  const style    = statusStyle(status)
  const isFull   = status === 'full'
  const inQueue  = !!myEntry
  const fillPct  = Math.round((queue.length / queue.capacity) * 100)

  // Wait estimate for next joiner
  const nextPos   = queue.length + 1
  const waitSecs  = estimateWaitSeconds(nextPos, queue.avgServiceSecs, queue.length, queue.capacity, 0)

  return (
    <div
      className="rounded-2xl overflow-hidden transition-all duration-300"
      style={{
        background: inQueue
          ? `linear-gradient(135deg, ${loc.accentBg}, rgba(22,27,34,0.97))`
          : 'rgba(22,27,34,0.9)',
        border:     `1px solid ${inQueue ? loc.accentColor : style.border}`,
        boxShadow:  inQueue
          ? `0 0 20px ${loc.accentBg}, inset 0 1px 0 rgba(255,255,255,0.05)`
          : 'inset 0 1px 0 rgba(255,255,255,0.03)',
      }}
    >
      {/* Fill bar */}
      <div className="h-0.5" style={{ background: 'rgba(45,55,72,0.4)' }}>
        <div
          className="h-0.5 transition-all duration-700"
          style={{
            width: `${fillPct}%`,
            background: `linear-gradient(90deg, ${loc.accentDim}, ${loc.accentColor})`,
          }}
        />
      </div>

      <div className="p-3.5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: loc.accentBg, border: `1px solid ${loc.accentBorder}` }}
            >
              <loc.Icon size={15} style={{ color: loc.accentColor }} />
            </div>
            <div className="min-w-0">
              <div className="text-white font-bold text-sm leading-tight truncate">{loc.name}</div>
              <div className="text-neutral-500 text-[10px] mt-0.5">{loc.zone}</div>
            </div>
          </div>

          {/* Status badge */}
          <div
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg flex-shrink-0"
            style={{ background: style.bg, border: `1px solid ${style.border}` }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{
                background: style.dot,
                boxShadow:  `0 0 4px ${style.dot}`,
                animation:  status === 'available' ? 'live-blink 2s ease-in-out infinite' : 'none',
              }}
            />
            <span className="text-[10px] font-bold" style={{ color: style.color }}>
              {style.label}
            </span>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          {[
            { label: 'In Queue',  value: `${queue.length} ${queue.length === 1 ? 'person' : 'people'}` },
            { label: 'Est. Wait', value: isFull ? '—' : `~${formatWait(waitSecs)}` },
            { label: 'Capacity',  value: `${fillPct}%` },
          ].map(({ label, value }) => (
            <div
              key={label}
              className="rounded-lg p-2 text-center"
              style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}
            >
              <div className="text-neutral-600 text-[9px] font-semibold uppercase tracking-wide leading-none mb-1">
                {label}
              </div>
              <div className="text-neutral-200 text-xs font-bold tabular-nums leading-none">{value}</div>
            </div>
          ))}
        </div>

        {/* Capacity bar */}
        <div className="mb-3 h-1.5 rounded-full" style={{ background: 'rgba(45,55,72,0.5)' }}>
          <div
            className="h-1.5 rounded-full transition-all duration-700"
            style={{
              width:      `${fillPct}%`,
              background: `linear-gradient(90deg, ${loc.accentDim}, ${loc.accentColor})`,
              boxShadow:  fillPct > 75 ? `0 0 6px ${loc.accentColor}66` : 'none',
            }}
          />
        </div>

        {/* Action */}
        {inQueue ? (
          <div
            className="flex items-center gap-2 rounded-xl px-3 py-2.5"
            style={{ background: loc.accentBg, border: `1px solid ${loc.accentBorder}` }}
          >
            <CheckCircle2 size={13} style={{ color: loc.accentColor, flexShrink: 0 }} />
            <span className="text-sm font-semibold flex-1" style={{ color: loc.accentColor }}>
              You're #{myEntry.position} in line
            </span>
            <ChevronRight size={13} style={{ color: loc.accentColor }} />
          </div>
        ) : (
          <button
            onClick={() => onJoin(loc.id)}
            disabled={isFull}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm
                       transition-all duration-200 active:scale-98 disabled:opacity-40 disabled:pointer-events-none"
            style={{
              background: isFull
                ? 'rgba(45,55,72,0.4)'
                : `linear-gradient(135deg, ${loc.accentDim}, ${loc.accentColor})`,
              color:      isFull ? '#64748B' : loc.accentColor === '#FFD600' ? '#1a1200' : '#fff',
              boxShadow:  isFull ? 'none' : `0 0 14px ${loc.accentBg}`,
              border:     isFull ? '1px solid rgba(45,55,72,0.4)' : '1px solid transparent',
            }}
          >
            {isFull
              ? <><AlertTriangle size={13} />Queue Full</>
              : <><Users size={13} />Join Queue</>
            }
          </button>
        )}
      </div>
    </div>
  )
}

/* ─── Summary bar ────────────────────────────────────────────────────────── */
function SummaryBar({ queues, tick }) {
  const total      = Object.values(queues).reduce((s, q) => s + q.length, 0)
  const fullCount  = Object.values(queues).filter(q => queueStatus(q.length, q.capacity) === 'full').length
  const quietest   = LOCATIONS.reduce((best, loc) => {
    const ratio = queues[loc.id].length / queues[loc.id].capacity
    return ratio < (queues[best.id].length / queues[best.id].capacity) ? loc : best
  }, LOCATIONS[0])

  return (
    <div
      className="rounded-2xl p-4 mb-4"
      style={{
        background: 'linear-gradient(135deg, #0D1117 0%, #0a1628 100%)',
        border:     '1px solid rgba(0,102,255,0.2)',
        boxShadow:  '0 0 32px rgba(0,102,255,0.07), inset 0 1px 0 rgba(255,255,255,0.04)',
      }}
    >
      {/* Top accent */}
      <div className="h-0.5 -mx-4 -mt-4 mb-3 rounded-t-2xl" style={{ background: 'linear-gradient(90deg, #0066FF, #00FF88, #FF6B00)' }} />

      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(0,102,255,0.18)', border: '1px solid rgba(0,102,255,0.3)' }}
          >
            <Clock size={13} className="text-primary-400" />
          </div>
          <span className="text-white font-bold text-sm">Queue Overview</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="live-dot text-[10px]">LIVE</span>
          <span className="text-neutral-600 text-[10px] tabular-nums">· {tick}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl p-2.5" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}>
          <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wider mb-1">Total Queuing</div>
          <div className="text-white font-extrabold text-lg tabular-nums leading-none">{total}</div>
        </div>
        <div className="rounded-xl p-2.5" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}>
          <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wider mb-1">Full Queues</div>
          <div
            className="font-extrabold text-lg tabular-nums leading-none"
            style={{ color: fullCount > 0 ? '#f87171' : '#00FF88' }}
          >
            {fullCount}
          </div>
        </div>
        <div className="rounded-xl p-2.5" style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}>
          <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wider mb-1">Quietest</div>
          <div className="text-secondary-400 font-bold text-xs leading-tight truncate">{quietest.name.split(' ')[0]}</div>
        </div>
      </div>
    </div>
  )
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export default function QueueManager() {
  const [state, dispatch] = useReducer(queuesReducer, null, () => ({
    queues:   buildInitialQueues(),
    myQueues: {},
    tick:     0,
  }))

  const [toasts,     setToasts]     = useState([])
  const [activeTab,  setActiveTab]  = useState('all')   // 'all' | 'mine'
  const notifRef = useRef({})

  // ── 5-second simulation tick ──
  useEffect(() => {
    const interval = setInterval(() => {
      dispatch({ type: 'TICK', tick: state.tick + 1 })

      // Advance user positions: 1 step forward per tick on average (stochastic)
      const advances = {}
      for (const id of Object.keys(state.myQueues)) {
        advances[id] = Math.random() < 0.55 ? 1 : 0   // ~55% chance to move forward each tick
      }
      if (Object.keys(state.myQueues).length > 0) {
        dispatch({ type: 'ADVANCE_MY_POSITIONS', advances })
      }
    }, 5000)
    return () => clearInterval(interval)
  }, [state.tick, state.myQueues])

  // ── Notification logic ──
  useEffect(() => {
    for (const [locId, entry] of Object.entries(state.myQueues)) {
      const { position, waitSecs, notified } = entry
      const key  = (evt) => !notified.includes(evt)

      let msg = null
      let evt = null

      if (position === 0 && key('served')) {
        evt = 'served';  msg = getNotificationCopy('served', { tick: state.tick })
      } else if (position === 1 && key('next')) {
        evt = 'next';    msg = getNotificationCopy('next', { tick: state.tick })
      } else if (position <= 3 && position > 1 && key('almost')) {
        evt = 'almost';  msg = getNotificationCopy('almost', { position, tick: state.tick })
      }

      if (msg && evt) {
        dispatch({ type: 'MARK_NOTIFIED', locationId: locId, event: evt })
        pushToast(msg)
      }
    }
  }, [state.myQueues]) // eslint-disable-line react-hooks/exhaustive-deps

  const pushToast = useCallback((message) => {
    const id = Date.now() + Math.random()
    setToasts(prev => [...prev, { id, message }])
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const handleJoin = useCallback((locationId) => {
    const q      = state.queues[locationId]
    const isShort = q.length < q.capacity * 0.3
    dispatch({ type: 'JOIN', locationId })

    // Humanized join notification
    const waitSecs = estimateWaitSeconds(q.length + 1, q.avgServiceSecs, q.length, q.capacity, state.tick)
    const copyEvt  = isShort ? 'joined_short' : 'joined_busy'
    const msg      = getNotificationCopy(copyEvt, { wait: formatWait(waitSecs), tick: state.tick })
    if (msg) pushToast(msg)

    // Auto-switch to 'mine' tab
    setActiveTab('mine')
  }, [state.queues, state.tick, pushToast])

  const handleLeave = useCallback((locationId) => {
    dispatch({ type: 'LEAVE', locationId })
  }, [])

  const myLocationIds  = Object.keys(state.myQueues)
  const hasMyQueues    = myLocationIds.length > 0

  return (
    <div className="flex flex-col h-full bg-surface-base relative">

      {/* Toast stack */}
      {toasts.length > 0 && (
        <div className="absolute top-0 left-0 right-0 z-50 px-3 pt-3 flex flex-col gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-col gap-2">
            {toasts.slice(-2).map(t => (
              <Toast key={t.id} message={t.message} onDismiss={() => dismissToast(t.id)} />
            ))}
          </div>
        </div>
      )}

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-3 pt-4 pb-24">

        <SummaryBar queues={state.queues} tick={state.tick} />

        {/* Tab toggle */}
        <div
          className="flex gap-1 p-1 rounded-xl mb-4"
          style={{ background: 'rgba(22,27,34,0.9)', border: '1px solid rgba(45,55,72,0.4)' }}
        >
          {[
            { id: 'all',  label: 'All Queues' },
            { id: 'mine', label: `My Tickets${hasMyQueues ? ` (${myLocationIds.length})` : ''}` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 py-2 rounded-lg text-xs font-bold transition-all duration-200"
              style={{
                background: activeTab === tab.id
                  ? 'linear-gradient(135deg, rgba(0,102,255,0.25), rgba(0,82,204,0.2))'
                  : 'transparent',
                color:  activeTab === tab.id ? '#66a3ff' : '#64748B',
                border: activeTab === tab.id ? '1px solid rgba(0,102,255,0.3)' : '1px solid transparent',
                boxShadow: activeTab === tab.id ? '0 0 12px rgba(0,102,255,0.15)' : 'none',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* My Tickets tab */}
        {activeTab === 'mine' && (
          <div className="animate-slide-up">
            {hasMyQueues ? (
              myLocationIds.map(locId => {
                const loc = LOCATIONS.find(l => l.id === locId)
                return (
                  <MyTicketCard
                    key={locId}
                    locationId={locId}
                    entry={state.myQueues[locId]}
                    loc={loc}
                    onLeave={handleLeave}
                  />
                )
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-16 gap-4">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center animate-float"
                  style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.5)' }}
                >
                  <QrCode size={28} className="text-neutral-600" />
                </div>
                <div className="text-center">
                  <p className="text-neutral-300 font-semibold text-sm">No tickets yet</p>
                  <p className="text-neutral-600 text-xs mt-1">Join a queue from the All Queues tab</p>
                </div>
                <button
                  onClick={() => setActiveTab('all')}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-primary-400
                             border border-primary-500/30 bg-primary-500/10 hover:bg-primary-500/20 transition-all"
                >
                  <ChevronRight size={14} />
                  Browse Queues
                </button>
              </div>
            )}
          </div>
        )}

        {/* All Queues tab */}
        {activeTab === 'all' && (
          <div className="flex flex-col gap-3 animate-slide-up">
            {LOCATIONS.map(loc => (
              <QueueCard
                key={loc.id}
                loc={loc}
                queue={state.queues[loc.id]}
                myEntry={state.myQueues[loc.id] ?? null}
                onJoin={handleJoin}
              />
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
