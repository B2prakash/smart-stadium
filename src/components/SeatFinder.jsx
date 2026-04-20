import { useState, useCallback, useRef } from 'react'
import {
  Search, MapPin, Navigation, Star,
  UtensilsCrossed, ShowerHead, AlertTriangle,
  ChevronRight, Eye, Ruler, Award,
  ArrowUpRight, CheckCircle2, X, Hash,
  CornerDownRight, Zap, Layers, TrendingUp,
} from 'lucide-react'

/* ─── Stadium data ────────────────────────────────────────────────────────── */
const CX = 140, CY = 112  // SVG viewport center

const LEVELS = [
  {
    id: 'lower', name: 'Lower Bowl', shortName: 'Lower',
    sections: ['A','B','C','D','E','F','G'],
    maxRow: 25, maxSeat: 28,
    rxi: 55, ryi: 42, rxo: 80, ryo: 62,
    color: '#00FF88', dim: '#00CC70',
    bg: 'rgba(0,255,136,0.14)', border: 'rgba(0,255,136,0.35)',
    glow: 'rgba(0,255,136,0.28)',
    levelNum: 1, price: 85,
  },
  {
    id: 'club', name: 'Club Level', shortName: 'Club',
    sections: ['H','I','J','K','L','M'],
    maxRow: 15, maxSeat: 22,
    rxi: 84, ryi: 66, rxo: 97, ryo: 76,
    color: '#3385ff', dim: '#0052CC',
    bg: 'rgba(0,102,255,0.14)', border: 'rgba(0,102,255,0.35)',
    glow: 'rgba(0,102,255,0.28)',
    levelNum: 2, price: 145,
  },
  {
    id: 'upper', name: 'Upper Deck', shortName: 'Upper',
    sections: ['N','O','P','Q','R','S','T'],
    maxRow: 40, maxSeat: 35,
    rxi: 100, ryi: 79, rxo: 114, ryo: 91,
    color: '#FF6B00', dim: '#FF5500',
    bg: 'rgba(255,107,0,0.14)', border: 'rgba(255,107,0,0.35)',
    glow: 'rgba(255,107,0,0.28)',
    levelNum: 3, price: 55,
  },
  {
    id: 'luxury', name: 'Luxury Suites', shortName: 'Suites',
    sections: ['U','V','W','X','Y','Z'],
    maxRow: 5, maxSeat: 12,
    rxi: 117, ryi: 94, rxo: 124, ryo: 100,
    color: '#FFD600', dim: '#E6C000',
    bg: 'rgba(255,214,0,0.14)', border: 'rgba(255,214,0,0.35)',
    glow: 'rgba(255,214,0,0.28)',
    levelNum: 4, price: 350,
  },
]

// Flat section lookup, computed once at module load
const SECTION_MAP = {}
for (const level of LEVELS) {
  const n = level.sections.length
  const arcWidth = 360 / n
  level.sections.forEach((id, i) => {
    const center = i * arcWidth
    SECTION_MAP[id] = {
      id, level,
      centerDeg: center,
      startDeg:  center - arcWidth / 2 + 1.8,
      endDeg:    center + arcWidth / 2 - 1.8,
    }
  })
}

const AMENITIES = {
  restrooms: [
    { id: 'r1', name: 'Restrooms — North',   angleDeg: 20  },
    { id: 'r2', name: 'Restrooms — East',    angleDeg: 110 },
    { id: 'r3', name: 'Restrooms — South',   angleDeg: 200 },
    { id: 'r4', name: 'Restrooms — West',    angleDeg: 290 },
  ],
  concessions: [
    { id: 'c1', name: 'The Dugout Grill',  angleDeg: 55,  items: ['Cheeseburger', 'Hot Dog', 'Nachos'] },
    { id: 'c2', name: 'Half-Time Eats',    angleDeg: 145, items: ['Pizza Slice', 'Loaded Fries', 'Soft Drink'] },
    { id: 'c3', name: 'Fan Zone Snacks',   angleDeg: 235, items: ['Bratwurst', 'Peanuts', 'Draft Beer'] },
    { id: 'c4', name: 'Striker Bites',     angleDeg: 325, items: ['Pulled Pork Bun', 'Onion Rings', 'Milkshake'] },
  ],
  exits: [
    { id: 'e1', name: 'Emergency Exit — North', angleDeg: 0   },
    { id: 'e2', name: 'Emergency Exit — East',  angleDeg: 90  },
    { id: 'e3', name: 'Emergency Exit — South', angleDeg: 180 },
    { id: 'e4', name: 'Emergency Exit — West',  angleDeg: 270 },
  ],
}

/* ─── Pure helpers ────────────────────────────────────────────────────────── */
function sectorPath(rxi, ryi, rxo, ryo, startDeg, endDeg) {
  const r = d => ((d - 90) * Math.PI) / 180
  const [s, e] = [r(startDeg), r(endDeg)]
  const f = n => +n.toFixed(2)
  const xi1 = CX + rxi * Math.cos(s), yi1 = CY + ryi * Math.sin(s)
  const xi2 = CX + rxi * Math.cos(e), yi2 = CY + ryi * Math.sin(e)
  const xo1 = CX + rxo * Math.cos(s), yo1 = CY + ryo * Math.sin(s)
  const xo2 = CX + rxo * Math.cos(e), yo2 = CY + ryo * Math.sin(e)
  const la = (endDeg - startDeg) > 180 ? 1 : 0
  return `M${f(xo1)} ${f(yo1)} A${rxo} ${ryo} 0 ${la} 1 ${f(xo2)} ${f(yo2)} L${f(xi2)} ${f(yi2)} A${rxi} ${ryi} 0 ${la} 0 ${f(xi1)} ${f(yi1)} Z`
}

function labelCenter(rxi, ryi, rxo, ryo, centerDeg) {
  const rad = ((centerDeg - 90) * Math.PI) / 180
  const rx = (rxi + rxo) / 2, ry = (ryi + ryo) / 2
  return { x: +(CX + rx * Math.cos(rad)).toFixed(2), y: +(CY + ry * Math.sin(rad)).toFixed(2) }
}

function angleDiff(a, b) {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

function getGate(centerDeg, levelId) {
  if (levelId === 'luxury') return 5
  if (centerDeg < 45 || centerDeg >= 315) return 1
  if (centerDeg >= 45  && centerDeg < 135) return 2
  if (centerDeg >= 135 && centerDeg < 225) return 3
  return 4
}

function getDirections(section, row, seat) {
  const data = SECTION_MAP[section]
  if (!data) return []
  const { level, centerDeg } = data
  const gate = getGate(centerDeg, level.id)
  const side = seat <= Math.ceil(level.maxSeat / 2) ? 'left' : 'right'
  const rowZone = row <= Math.ceil(level.maxRow / 3)
    ? 'front block' : row <= Math.ceil(2 * level.maxRow / 3)
      ? 'middle block' : 'rear block'
  const stairsLine =
    level.levelNum === 1 ? 'Follow the main concourse' :
    level.levelNum === 4 ? 'Take the private elevator to Level 4' :
    `Take stairs or escalator up to Level ${level.levelNum}`

  return [
    { icon: 'gate',   step: 1, text: `Enter through Gate ${gate}` },
    { icon: 'stairs', step: 2, text: stairsLine },
    { icon: 'signs',  step: 3, text: `Follow "${level.name}" signage to Section ${section}` },
    { icon: 'row',    step: 4, text: `Find Row ${row} — it's in the ${rowZone}` },
    { icon: 'seat',   step: 5, text: `Seat ${seat} will be on your ${side}` },
    { icon: 'enjoy',  step: 6, text: `You're in — kick back and enjoy! 🏟️` },
  ]
}

function getNearestAmenities(sectionId) {
  const sec = SECTION_MAP[sectionId]
  if (!sec) return null
  const { centerDeg } = sec
  const nearest = list =>
    list
      .map(a => ({ ...a, feet: Math.round((angleDiff(centerDeg, a.angleDeg) / 360) * 1260) }))
      .sort((a, b) => a.feet - b.feet)
      .slice(0, 3)
  return {
    restrooms:   nearest(AMENITIES.restrooms),
    concessions: nearest(AMENITIES.concessions),
    exits:       nearest(AMENITIES.exits).slice(0, 2),
  }
}

function getViewQuality(section, row) {
  const data = SECTION_MAP[section]
  if (!data) return null
  const { level, centerDeg } = data
  const ratio = (row - 1) / Math.max(level.maxRow - 1, 1)
  const baseStar = { lower: 4.5, club: 4.3, upper: 3.1, luxury: 4.9 }[level.id]
  const stars = Math.round(Math.max(1, Math.min(5, baseStar - ratio * 1.4)) * 2) / 2
  const baseDist = { lower: 32, club: 95, upper: 148, luxury: 108 }[level.id]
  const distance = Math.round(baseDist + ratio * 48)
  const norm = ((centerDeg % 180) + 180) % 180
  const angle = norm < 28 || norm > 152 ? 'End Zone' : norm < 62 || norm > 118 ? 'Corner' : 'Sideline'
  return { stars, distance, angle }
}

function getUpgrades(sectionId) {
  const data = SECTION_MAP[sectionId]
  if (!data) return []
  const { price } = data.level
  const results = []
  const tags = ['Best Value', 'Premium Pick', 'VIP Experience']
  for (const level of LEVELS) {
    if (results.length >= 3) break
    if (level.price <= price) continue
    results.push({ level, priceDiff: level.price - price, tag: tags[results.length] })
  }
  if (results.length < 3 && data.level.id !== 'luxury') {
    results.push({ level: data.level, priceDiff: 30, tag: 'Premium Row', premiumRow: true })
  }
  return results.slice(0, 3)
}

function validateSeat(section, row, seat) {
  const s = section.toUpperCase().trim()
  const data = SECTION_MAP[s]
  if (!data) return { error: `Section "${s}" doesn't exist — try A through Z.` }
  const r = parseInt(row), se = parseInt(seat)
  if (isNaN(r) || r < 1 || r > data.level.maxRow)
    return { error: `Row must be 1–${data.level.maxRow} for ${data.level.name}.` }
  if (isNaN(se) || se < 1 || se > data.level.maxSeat)
    return { error: `Seat must be 1–${data.level.maxSeat} in Section ${s}.` }
  return { section: s, row: r, seat: se, sectionData: data }
}

/* ─── Interactive SVG Map ─────────────────────────────────────────────────── */
function StadiumMap({ foundSection, highlightSection, onSectionClick }) {
  const active = foundSection || highlightSection

  return (
    <div
      className="relative rounded-2xl overflow-hidden"
      style={{
        background: 'radial-gradient(ellipse 80% 60% at 50% 40%, #0a1628 0%, #0D1117 100%)',
        border: '1px solid rgba(45,55,72,0.6)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
      }}
    >
      {/* Top shimmer bar */}
      <div className="h-0.5" style={{ background: 'linear-gradient(90deg, #0066FF, #00FF88, #FF6B00, #FFD600)' }} />

      <svg
        viewBox="0 0 280 224"
        width="100%"
        style={{ display: 'block' }}
        aria-label="Stadium seating map"
      >
        {/* ── Ambient glow behind the pitch ── */}
        <defs>
          <radialGradient id="fieldGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#1a4a2a" stopOpacity="1" />
            <stop offset="100%" stopColor="#0d2218" stopOpacity="1" />
          </radialGradient>
          <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="sectionGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {/* ── Section rings ── */}
        {LEVELS.map(level => {
          const n = level.sections.length
          const arcWidth = 360 / n
          return (
            <g key={level.id}>
              {level.sections.map((id, i) => {
                const center = i * arcWidth
                const start  = center - arcWidth / 2 + 1.8
                const end    = center + arcWidth / 2 - 1.8
                const path   = sectorPath(level.rxi, level.ryi, level.rxo, level.ryo, start, end)
                const lPos   = labelCenter(level.rxi, level.ryi, level.rxo, level.ryo, center)
                const isActive = id === active
                const ringW  = level.rxo - level.rxi

                return (
                  <g key={id} style={{ cursor: 'pointer' }} onClick={() => onSectionClick(id)}>
                    {/* Glow layer for selected */}
                    {isActive && (
                      <path
                        d={sectorPath(level.rxi - 2, level.ryi - 1.5, level.rxo + 2, level.ryo + 1.5, start, end)}
                        fill={level.color}
                        opacity="0.22"
                        filter="url(#sectionGlow)"
                      />
                    )}
                    <path
                      d={path}
                      fill={isActive ? level.color : level.bg.replace('0.14', '0.10')}
                      stroke={isActive ? level.color : level.border.replace('0.35','0.22')}
                      strokeWidth={isActive ? 1.2 : 0.7}
                      style={{ transition: 'fill 0.2s, stroke 0.2s' }}
                    />
                    {/* Section letter label — only where ring is wide enough */}
                    {ringW > 10 && (
                      <text
                        x={lPos.x} y={lPos.y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={ringW > 18 ? 6.5 : 5}
                        fontWeight="700"
                        fontFamily="system-ui, sans-serif"
                        fill={isActive ? (level.id === 'luxury' ? '#1a1200' : '#fff') : level.color}
                        opacity={isActive ? 1 : 0.75}
                        style={{ pointerEvents: 'none', transition: 'fill 0.2s' }}
                      >
                        {id}
                      </text>
                    )}
                  </g>
                )
              })}
            </g>
          )
        })}

        {/* ── Field / Pitch ── */}
        {/* Outer boundary */}
        <ellipse cx={CX} cy={CY} rx={51} ry={38} fill="url(#fieldGlow)" stroke="#1f4a2e" strokeWidth="1" />
        {/* Pitch outline */}
        <ellipse cx={CX} cy={CY} rx={47} ry={35} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="0.7" />
        {/* Halfway line (vertical through center) */}
        <line x1={CX} y1={CY - 35} x2={CX} y2={CY + 35} stroke="rgba(255,255,255,0.10)" strokeWidth="0.7" />
        {/* Center circle */}
        <circle cx={CX} cy={CY} r={9} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="0.7" />
        {/* Center spot */}
        <circle cx={CX} cy={CY} r={1.8} fill="rgba(255,255,255,0.22)" />
        {/* Penalty area left */}
        <rect
          x={CX - 47} y={CY - 12}
          width={14} height={24}
          fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6"
        />
        {/* Penalty area right */}
        <rect
          x={CX + 33} y={CY - 12}
          width={14} height={24}
          fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6"
        />
        {/* Goal left */}
        <rect x={CX - 50} y={CY - 5.5} width={3} height={11} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
        {/* Goal right */}
        <rect x={CX + 47} y={CY - 5.5} width={3} height={11} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
        {/* "FIELD" label */}
        <text
          x={CX} y={CY}
          textAnchor="middle" dominantBaseline="middle"
          fontSize="5.5" fontWeight="700" fontFamily="system-ui, sans-serif"
          fill="rgba(255,255,255,0.18)" letterSpacing="1.5"
        >
          FIELD
        </text>

        {/* ── Compass rose (bottom-right) ── */}
        <g transform={`translate(260, 205)`}>
          <circle cx={0} cy={0} r={8} fill="rgba(22,27,34,0.8)" stroke="rgba(45,55,72,0.5)" strokeWidth="0.8" />
          <text x={0} y={-2.5} textAnchor="middle" dominantBaseline="middle" fontSize="4.5" fontWeight="800" fill="rgba(0,255,136,0.7)" fontFamily="system-ui, sans-serif">N</text>
          <line x1={0} y1={-6.5} x2={0} y2={-3.5} stroke="rgba(0,255,136,0.6)" strokeWidth="0.8" />
        </g>

        {/* ── Selected section pin ── */}
        {active && (() => {
          const data = SECTION_MAP[active]
          if (!data) return null
          const { level, centerDeg } = data
          const rad  = ((centerDeg - 90) * Math.PI) / 180
          const mr   = (level.rxi + level.rxo) / 2
          const mrY  = (level.ryi + level.ryo) / 2
          const px   = +(CX + mr * Math.cos(rad)).toFixed(1)
          const py   = +(CY + mrY * Math.sin(rad)).toFixed(1)
          return (
            <g filter="url(#glow)">
              <circle cx={px} cy={py} r={4.5} fill={level.color} opacity="0.9" />
              <circle cx={px} cy={py} r={2}   fill="#fff"        opacity="0.9" />
            </g>
          )
        })()}
      </svg>

      {/* Level legend */}
      <div className="absolute bottom-2 left-3 flex flex-col gap-1">
        {LEVELS.map(level => (
          <div key={level.id} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm" style={{ background: level.color, opacity: 0.85 }} />
            <span className="text-[9px] font-semibold" style={{ color: level.color, opacity: 0.75 }}>{level.shortName}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── Search Form ─────────────────────────────────────────────────────────── */
function SearchForm({ onFind, isSearching, error }) {
  const [section, setSection] = useState('')
  const [row,     setRow]     = useState('')
  const [seat,    setSeat]    = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    onFind(section, row, seat)
  }

  const inputStyle = {
    background: 'rgba(28,34,48,0.9)',
    border:     '1px solid rgba(45,55,72,0.6)',
    color:      '#F1F5F9',
    borderRadius: '0.625rem',
    fontSize:   '0.875rem',
    outline:    'none',
    transition: 'border-color 0.15s',
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-3 gap-2 mb-3">
        {[
          { label: 'Section', value: section, setter: setSection, placeholder: 'A–Z',    maxLength: 1 },
          { label: 'Row',     value: row,     setter: setRow,     placeholder: '1–40',   maxLength: 2 },
          { label: 'Seat',    value: seat,    setter: setSeat,    placeholder: '1–35',   maxLength: 2 },
        ].map(({ label, value, setter, placeholder, maxLength }) => (
          <div key={label}>
            <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1.5">{label}</label>
            <input
              value={value}
              onChange={e => setter(e.target.value)}
              placeholder={placeholder}
              maxLength={maxLength}
              style={inputStyle}
              className="w-full px-3 py-2.5 text-center font-bold uppercase"
              onFocus={e => { e.target.style.borderColor = '#0066FF'; e.target.style.boxShadow = '0 0 0 2px rgba(0,102,255,0.2)' }}
              onBlur={e  => { e.target.style.borderColor = 'rgba(45,55,72,0.6)'; e.target.style.boxShadow = 'none' }}
            />
          </div>
        ))}
      </div>

      {error && (
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-xl mb-3 text-xs font-medium"
          style={{ background: 'rgba(239,68,68,0.10)', border: '1px solid rgba(239,68,68,0.28)', color: '#f87171' }}
        >
          <AlertTriangle size={12} className="flex-shrink-0" />
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isSearching || !section.trim()}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm
                   transition-all duration-200 active:scale-98 disabled:opacity-50 disabled:pointer-events-none"
        style={{
          background: 'linear-gradient(135deg, #0066FF, #0052CC)',
          color: '#fff',
          boxShadow: '0 0 16px rgba(0,102,255,0.3)',
          border: '1px solid transparent',
        }}
      >
        {isSearching
          ? <><Zap size={14} className="animate-spin" />Locating seat…</>
          : <><Search size={14} />Find My Seat</>
        }
      </button>
    </form>
  )
}

/* ─── Found Banner ────────────────────────────────────────────────────────── */
function FoundBanner({ result, onClear }) {
  const { section, row, seat, sectionData } = result
  const { level } = sectionData
  return (
    <div
      className="rounded-2xl overflow-hidden animate-slide-up"
      style={{
        background: `linear-gradient(135deg, ${level.bg.replace('0.14','0.20')}, rgba(22,27,34,0.97))`,
        border: `1px solid ${level.color}`,
        boxShadow: `0 0 24px ${level.glow}, inset 0 1px 0 rgba(255,255,255,0.06)`,
      }}
    >
      <div className="h-0.5" style={{ background: `linear-gradient(90deg, ${level.dim}, ${level.color})` }} />
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-extrabold text-lg"
            style={{ background: level.bg, border: `1px solid ${level.border}`, color: level.color }}
          >
            {section}
          </div>
          <div className="min-w-0">
            <div className="text-white font-extrabold text-base leading-tight">
              Section {section} · Row {row} · Seat {seat}
            </div>
            <div
              className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
              style={{ background: level.bg, color: level.color, border: `1px solid ${level.border}` }}
            >
              <Layers size={9} />
              {level.name}
            </div>
          </div>
        </div>
        <button onClick={onClear} className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors">
          <X size={14} className="text-neutral-500" />
        </button>
      </div>
    </div>
  )
}

/* ─── View Quality Card ───────────────────────────────────────────────────── */
function ViewQualityCard({ quality, level }) {
  const { stars, distance, angle } = quality
  const full  = Math.floor(stars)
  const half  = stars % 1 !== 0
  const empty = 5 - full - (half ? 1 : 0)

  return (
    <div
      className="rounded-2xl p-4 animate-fade-scale"
      style={{
        background: 'rgba(22,27,34,0.95)',
        border: '1px solid rgba(45,55,72,0.5)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,214,0,0.15)', border: '1px solid rgba(255,214,0,0.3)' }}>
          <Eye size={13} style={{ color: '#FFD600' }} />
        </div>
        <span className="text-white font-bold text-sm">View Quality</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {/* Star rating */}
        <div className="col-span-1 rounded-xl p-3 flex flex-col items-center gap-1.5"
          style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}
        >
          <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wider">Rating</div>
          <div className="flex gap-0.5">
            {Array.from({ length: full  }).map((_, i) => <Star key={`f${i}`} size={10} fill="#FFD600" style={{ color: '#FFD600' }} />)}
            {half && <Star size={10} fill="url(#half)" style={{ color: '#FFD600' }} />}
            {Array.from({ length: empty }).map((_, i) => <Star key={`e${i}`} size={10} fill="rgba(45,55,72,0.8)" style={{ color: 'rgba(45,55,72,0.8)' }} />)}
          </div>
          <span className="text-white font-extrabold text-sm tabular-nums">{stars.toFixed(1)}</span>
        </div>

        {/* Distance */}
        <div className="rounded-xl p-3 flex flex-col items-center gap-1.5"
          style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}
        >
          <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wider">Distance</div>
          <Ruler size={13} className="text-primary-400" />
          <span className="text-white font-extrabold text-sm tabular-nums">{distance}ft</span>
        </div>

        {/* Angle */}
        <div className="rounded-xl p-3 flex flex-col items-center gap-1.5"
          style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}
        >
          <div className="text-neutral-500 text-[9px] font-semibold uppercase tracking-wider">Angle</div>
          <Award size={13} style={{ color: level.color }} />
          <span className="text-[10px] font-bold text-center leading-tight" style={{ color: level.color }}>{angle}</span>
        </div>
      </div>
    </div>
  )
}

/* ─── Directions Card ─────────────────────────────────────────────────────── */
const STEP_ICONS = {
  gate:   { Icon: MapPin,         color: '#0066FF' },
  stairs: { Icon: TrendingUp,     color: '#00FF88' },
  signs:  { Icon: Navigation,     color: '#FF6B00' },
  row:    { Icon: Hash,           color: '#A855F7' },
  seat:   { Icon: CheckCircle2,   color: '#FFD600' },
  enjoy:  { Icon: Zap,            color: '#00FF88' },
}

function DirectionsCard({ steps }) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div
      className="rounded-2xl overflow-hidden animate-fade-scale"
      style={{
        background: 'rgba(22,27,34,0.95)',
        border: '1px solid rgba(45,55,72,0.5)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
      }}
    >
      <button
        className="w-full flex items-center justify-between px-4 py-3"
        onClick={() => setExpanded(p => !p)}
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(0,102,255,0.15)', border: '1px solid rgba(0,102,255,0.3)' }}>
            <Navigation size={13} className="text-primary-400" />
          </div>
          <span className="text-white font-bold text-sm">Step-by-Step Directions</span>
        </div>
        <ChevronRight
          size={14} className="text-neutral-500 transition-transform duration-200"
          style={{ transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
        />
      </button>

      {expanded && (
        <div className="px-4 pb-4 animate-slide-down">
          <div className="relative">
            {/* Vertical connector */}
            <div
              className="absolute left-[17px] top-4 bottom-4 w-px"
              style={{ background: 'linear-gradient(180deg, rgba(0,102,255,0.3), rgba(0,255,136,0.2), transparent)' }}
            />
            <div className="flex flex-col gap-3">
              {steps.map((step, idx) => {
                const cfg = STEP_ICONS[step.icon] ?? STEP_ICONS.seat
                const { Icon, color } = cfg
                const isLast = idx === steps.length - 1
                return (
                  <div
                    key={step.step}
                    className="flex items-start gap-3 animate-slide-right"
                    style={{ animationDelay: `${idx * 60}ms` }}
                  >
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 relative z-10"
                      style={{
                        background: `rgba(${color === '#0066FF' ? '0,102,255' : color === '#00FF88' ? '0,255,136' : color === '#FF6B00' ? '255,107,0' : color === '#A855F7' ? '168,85,247' : color === '#FFD600' ? '255,214,0' : '0,255,136'},0.15)`,
                        border: `1px solid ${color}44`,
                      }}
                    >
                      <Icon size={14} style={{ color }} />
                    </div>
                    <div className="flex-1 pt-1.5">
                      <div className={`text-sm leading-snug font-${isLast ? 'bold' : 'medium'}`} style={{ color: isLast ? '#00FF88' : '#CBD5E1' }}>
                        {step.text}
                      </div>
                    </div>
                    <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-1" style={{ background: 'rgba(45,55,72,0.5)' }}>
                      <span className="text-[9px] font-bold text-neutral-500">{step.step}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── Amenities Panel ─────────────────────────────────────────────────────── */
function AmenitiesPanel({ amenities }) {
  const [tab, setTab] = useState('restrooms')

  const tabs = [
    { id: 'restrooms',   label: 'Restrooms',    Icon: ShowerHead,     color: '#0066FF' },
    { id: 'concessions', label: 'Food',          Icon: UtensilsCrossed,color: '#FF6B00' },
    { id: 'exits',       label: 'Exits',         Icon: AlertTriangle,  color: '#EF4444' },
  ]

  return (
    <div
      className="rounded-2xl overflow-hidden animate-fade-scale"
      style={{
        background: 'rgba(22,27,34,0.95)',
        border: '1px solid rgba(45,55,72,0.5)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
      }}
    >
      <div className="px-4 pt-3 pb-2 flex items-center gap-2 border-b border-[#1C2230]">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,107,0,0.15)', border: '1px solid rgba(255,107,0,0.3)' }}>
          <MapPin size={13} style={{ color: '#FF6B00' }} />
        </div>
        <span className="text-white font-bold text-sm">Nearby Amenities</span>
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-[#1C2230]">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold transition-all duration-150"
            style={{
              color:         tab === t.id ? t.color : '#475569',
              borderBottom:  tab === t.id ? `2px solid ${t.color}` : '2px solid transparent',
              background:    tab === t.id ? `rgba(${t.color === '#0066FF' ? '0,102,255' : t.color === '#FF6B00' ? '255,107,0' : '239,68,68'},0.06)` : 'transparent',
            }}
          >
            <t.Icon size={13} />
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-3 flex flex-col gap-2 animate-fade-in">
        {tab === 'restrooms' && amenities.restrooms.map((r, i) => (
          <div key={r.id}
            className="flex items-center justify-between rounded-xl px-3 py-2.5"
            style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)', animationDelay: `${i*50}ms` }}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(0,102,255,0.12)', border: '1px solid rgba(0,102,255,0.25)' }}>
                <ShowerHead size={12} className="text-primary-400" />
              </div>
              <span className="text-neutral-200 text-xs font-semibold">{r.name}</span>
            </div>
            <div className="flex items-center gap-1" style={{ color: r.feet < 200 ? '#00FF88' : r.feet < 400 ? '#F59E0B' : '#64748B' }}>
              <Ruler size={10} />
              <span className="text-[10px] font-bold tabular-nums">{r.feet}ft</span>
            </div>
          </div>
        ))}

        {tab === 'concessions' && amenities.concessions.map((c, i) => (
          <div key={c.id}
            className="rounded-xl px-3 py-2.5"
            style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,107,0,0.12)', border: '1px solid rgba(255,107,0,0.25)' }}>
                  <UtensilsCrossed size={10} style={{ color: '#FF6B00' }} />
                </div>
                <span className="text-neutral-200 text-xs font-bold">{c.name}</span>
              </div>
              <span className="text-[10px] font-bold tabular-nums" style={{ color: c.feet < 250 ? '#00FF88' : '#64748B' }}>{c.feet}ft</span>
            </div>
            <div className="flex gap-1.5 flex-wrap pl-8">
              {c.items.map(item => (
                <span key={item}
                  className="text-[9px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(255,107,0,0.10)', border: '1px solid rgba(255,107,0,0.22)', color: '#ff9633' }}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        ))}

        {tab === 'exits' && amenities.exits.map((ex, i) => (
          <div key={ex.id}
            className="flex items-center justify-between rounded-xl px-3 py-2.5"
            style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}>
                <AlertTriangle size={12} className="text-red-400" />
              </div>
              <span className="text-neutral-200 text-xs font-semibold">{ex.name}</span>
            </div>
            <span className="text-[10px] font-bold tabular-nums text-red-400">{ex.feet}ft</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── Upgrades Panel ──────────────────────────────────────────────────────── */
function UpgradesPanel({ upgrades, currentLevel }) {
  return (
    <div
      className="rounded-2xl overflow-hidden animate-fade-scale"
      style={{
        background: 'linear-gradient(135deg, rgba(0,102,255,0.06), rgba(22,27,34,0.97))',
        border: '1px solid rgba(0,102,255,0.22)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
      }}
    >
      <div className="px-4 pt-3 pb-2 flex items-center gap-2 border-b border-[#1C2230]">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(0,102,255,0.15)', border: '1px solid rgba(0,102,255,0.3)' }}>
          <ArrowUpRight size={13} className="text-primary-400" />
        </div>
        <div>
          <div className="text-white font-bold text-sm leading-tight">Better Seats Available</div>
          <div className="text-neutral-500 text-[10px]">Upgrade from {currentLevel.name}</div>
        </div>
      </div>

      <div className="p-3 flex flex-col gap-2">
        {upgrades.map((up, i) => (
          <div
            key={i}
            className="rounded-xl overflow-hidden transition-all duration-200 hover:scale-[1.01] active:scale-99"
            style={{
              background: `linear-gradient(135deg, ${up.level.bg}, rgba(22,27,34,0.9))`,
              border: `1px solid ${up.level.border}`,
            }}
          >
            <div className="flex items-center justify-between px-3 py-3 gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 font-extrabold text-xs"
                  style={{ background: up.level.bg, border: `1px solid ${up.level.border}`, color: up.level.color }}
                >
                  {up.level.shortName[0]}
                </div>
                <div className="min-w-0">
                  <div className="text-white font-bold text-xs leading-tight">
                    {up.premiumRow ? `${up.level.name} — Front Rows` : up.level.name}
                  </div>
                  <div
                    className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold"
                    style={{ background: up.level.bg, color: up.level.color }}
                  >
                    {up.tag}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <div className="text-right">
                  <div className="text-neutral-400 text-[9px]">upgrade</div>
                  <div className="font-extrabold text-sm tabular-nums" style={{ color: up.level.color }}>
                    +${up.priceDiff}
                  </div>
                </div>
                <button
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-150 active:scale-95"
                  style={{
                    background: `linear-gradient(135deg, ${up.level.dim}, ${up.level.color})`,
                    color: up.level.id === 'luxury' ? '#1a1200' : '#fff',
                    boxShadow: `0 0 10px ${up.level.glow}`,
                  }}
                >
                  Upgrade
                  <ChevronRight size={10} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── Main SeatFinder ─────────────────────────────────────────────────────── */
export default function SeatFinder() {
  const [result,       setResult]       = useState(null)
  const [error,        setError]        = useState(null)
  const [isSearching,  setIsSearching]  = useState(false)
  const [hoverSection, setHoverSection] = useState(null)
  const resultsRef = useRef(null)

  const handleFind = useCallback((section, row, seat) => {
    setError(null)
    setIsSearching(true)
    setTimeout(() => {
      const validated = validateSeat(section, row, seat)
      if (validated.error) {
        setError(validated.error)
        setResult(null)
      } else {
        setResult(validated)
        setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
      }
      setIsSearching(false)
    }, 500)
  }, [])

  const handleMapClick = useCallback((sectionId) => {
    const data = SECTION_MAP[sectionId]
    if (!data) return
    // Pre-fill section, clear existing result
    setResult(null)
    setError(null)
    setHoverSection(sectionId)
  }, [])

  const amenities   = result ? getNearestAmenities(result.section)         : null
  const viewQuality = result ? getViewQuality(result.section, result.row)   : null
  const directions  = result ? getDirections(result.section, result.row, result.seat) : []
  const upgrades    = result ? getUpgrades(result.section)                  : []

  return (
    <div className="flex flex-col h-full bg-surface-base">
      <div className="flex-1 overflow-y-auto px-3 pt-4 pb-28">

        {/* Page header */}
        <div className="flex items-center gap-2 mb-4">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(0,102,255,0.18)', border: '1px solid rgba(0,102,255,0.3)' }}
          >
            <MapPin size={15} className="text-primary-400" />
          </div>
          <div>
            <h2 className="text-white font-extrabold text-base leading-tight">Seat Finder</h2>
            <p className="text-neutral-500 text-[10px]">Thunder Dome Arena · 26 sections</p>
          </div>
        </div>

        {/* Interactive map */}
        <div className="mb-4">
          <StadiumMap
            foundSection={result?.section ?? null}
            highlightSection={hoverSection}
            onSectionClick={handleMapClick}
          />
          {hoverSection && !result && (
            <div className="mt-2 flex items-center gap-2 px-3 py-1.5 rounded-xl animate-fade-in"
              style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}
            >
              <div className="w-4 h-4 rounded-md flex items-center justify-center font-bold text-[10px]"
                style={{ background: SECTION_MAP[hoverSection]?.level.bg, color: SECTION_MAP[hoverSection]?.level.color }}>
                {hoverSection}
              </div>
              <span className="text-neutral-300 text-xs font-semibold">
                Section {hoverSection} — {SECTION_MAP[hoverSection]?.level.name}
              </span>
              <span className="text-neutral-600 text-[10px] ml-auto">
                Rows 1–{SECTION_MAP[hoverSection]?.level.maxRow}
              </span>
            </div>
          )}
        </div>

        {/* Search form */}
        <div
          className="rounded-2xl p-4 mb-4"
          style={{
            background: 'rgba(22,27,34,0.97)',
            border: '1px solid rgba(45,55,72,0.5)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
          }}
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(0,102,255,0.15)', border: '1px solid rgba(0,102,255,0.28)' }}>
              <Search size={12} className="text-primary-400" />
            </div>
            <span className="text-white font-bold text-sm">Find My Seat</span>
          </div>
          <SearchForm onFind={handleFind} isSearching={isSearching} error={error} />
        </div>

        {/* Results */}
        {result && (
          <div ref={resultsRef} className="flex flex-col gap-3">
            <FoundBanner result={result} onClear={() => { setResult(null); setHoverSection(null) }} />
            {viewQuality && <ViewQualityCard quality={viewQuality} level={result.sectionData.level} />}
            <DirectionsCard steps={directions} />
            {amenities && <AmenitiesPanel amenities={amenities} />}
            {upgrades.length > 0 && <UpgradesPanel upgrades={upgrades} currentLevel={result.sectionData.level} />}
          </div>
        )}

      </div>
    </div>
  )
}
