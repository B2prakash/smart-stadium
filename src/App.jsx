import { useRef, useEffect, useState } from 'react'
import {
  LayoutDashboard, Users, Clock, UtensilsCrossed, MoreHorizontal,
  Shield, ShieldOff, Bell, ChevronRight, Zap,
} from 'lucide-react'
import { StadiumProvider, useStadium } from './contexts/StadiumContext'
import CrowdHeatMap from './components/CrowdHeatMap'
import QueueManager from './components/QueueManager'
import SeatFinder    from './components/SeatFinder'
import FoodOrdering    from './components/FoodOrdering'
import ParkingTracker  from './components/ParkingTracker'
import AdminDashboard  from './components/AdminDashboard'

/* ─── Tab config ────────────────────────────────────────────────────────────── */
const TABS = [
  { id: 'home',   label: 'Home',   Icon: LayoutDashboard },
  { id: 'crowds', label: 'Crowds', Icon: Users           },
  { id: 'queue',  label: 'Queue',  Icon: Clock           },
  { id: 'food',   label: 'Food',   Icon: UtensilsCrossed },
  { id: 'more',   label: 'More',   Icon: MoreHorizontal  },
]

/* ─── Placeholder tab views ─────────────────────────────────────────────────── */
function PlaceholderView({ tabId }) {
  const labels = {
    home:   { title: 'Dashboard',            sub: 'Live match stats, alerts & quick actions' },
    queue:  { title: 'Queue Intelligence',   sub: 'Gate & facility wait times'               },
    food:   { title: 'Food & Beverage',      sub: 'Stand availability & promotions'          },
    more:   { title: 'More',                 sub: 'Settings, accessibility & support'        },
  }
  const { title, sub } = labels[tabId] || {}
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 py-20 animate-fade-scale">
      <div className="w-16 h-16 rounded-2xl bg-surface-overlay flex items-center justify-center
                      border border-[#2D3748] animate-float">
        <Zap size={28} className="text-primary-400" />
      </div>
      <h3 className="text-neutral-100 text-xl font-bold">{title}</h3>
      <p className="text-neutral-500 text-sm text-center max-w-xs">{sub}</p>
      <div className="flex gap-2 mt-2">
        <div className="skeleton h-3 w-24 rounded-full" />
        <div className="skeleton h-3 w-16 rounded-full" />
      </div>
    </div>
  )
}

/* ─── Tab view router ──────────────────────────────────────────────────────── */
function TabView({ tabId }) {
  const { state } = useStadium()
  if (tabId === 'home')   return state.isAdmin ? <AdminDashboard /> : <ParkingTracker />
  if (tabId === 'crowds') return <CrowdHeatMap />
  if (tabId === 'queue')  return <QueueManager />
  if (tabId === 'food')   return <FoodOrdering />
  if (tabId === 'more')   return <SeatFinder />
  return <PlaceholderView tabId={tabId} />
}

/* ─── Header ────────────────────────────────────────────────────────────────── */
function Header() {
  const { state, toggleAdmin, addNotification } = useStadium()
  const { event, isAdmin, notifications } = state
  const unread = notifications.filter(n => !n.read).length

  const now   = new Date()
  const dateStr = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

  function handleAdminToggle() {
    toggleAdmin()
    addNotification({
      type:    isAdmin ? 'info' : 'success',
      message: isAdmin ? 'Admin mode disabled' : 'Admin mode enabled',
      read:    false,
    })
  }

  return (
    <header
      className="relative z-50 flex-shrink-0 glass border-b border-[#2D3748]"
      style={{ borderBottom: '1px solid rgba(45,55,72,0.8)' }}
    >
      {/* Top accent stripe */}
      <div
        className="h-0.5 w-full"
        style={{ background: 'linear-gradient(90deg, #0066FF 0%, #00FF88 50%, #FF6B00 100%)' }}
      />

      <div className="px-4 pt-3 pb-2">
        {/* Row 1: stadium + controls */}
        <div className="flex items-start justify-between gap-2 mb-2">

          {/* Left: stadium name + live pill */}
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #0066FF, #0052CC)' }}
            >
              <Zap size={16} className="text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-white font-extrabold text-base leading-none truncate">
                  {event.stadiumName}
                </span>
                {event.isLive && (
                  <span className="live-dot text-[10px] flex-shrink-0">LIVE</span>
                )}
              </div>
              <div className="text-neutral-500 text-[11px] mt-0.5 leading-none">
                {dateStr} · {event.kickoff}
              </div>
            </div>
          </div>

          {/* Right: notification bell + admin toggle */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              className="relative w-8 h-8 rounded-lg flex items-center justify-center
                         bg-surface-overlay border border-[#2D3748]
                         hover:border-[#475569] transition-all duration-150 active:scale-95"
              aria-label="Notifications"
            >
              <Bell size={15} className="text-neutral-400" />
              {unread > 0 && (
                <span
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px]
                             font-bold flex items-center justify-center text-white"
                  style={{ background: '#EF4444', boxShadow: '0 0 6px rgba(239,68,68,0.6)' }}
                >
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>

            <button
              onClick={handleAdminToggle}
              className={[
                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold',
                'border transition-all duration-200 active:scale-95',
                isAdmin
                  ? 'text-accent-400 border-accent-500/40 bg-accent-500/10 hover:bg-accent-500/20'
                  : 'text-neutral-400 border-[#2D3748] bg-surface-overlay hover:border-[#475569]',
              ].join(' ')}
              aria-label={isAdmin ? 'Disable admin' : 'Enable admin'}
            >
              {isAdmin
                ? <><Shield size={12} /><span>Admin</span></>
                : <><ShieldOff size={12} /><span>Admin</span></>
              }
            </button>
          </div>
        </div>

        {/* Row 2: match pill */}
        <div
          className="flex items-center justify-between rounded-lg px-3 py-2"
          style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.6)' }}
        >
          {/* Home team */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div
              className="w-6 h-6 rounded-md flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #0066FF, #0052CC)' }}
            />
            <span className="text-white text-xs font-bold truncate">{event.homeTeam}</span>
          </div>

          {/* Score */}
          <div className="flex items-center gap-2 flex-shrink-0 mx-3">
            <span
              className="score-display text-lg font-extrabold tabular-nums text-white"
              style={{ textShadow: '0 0 12px rgba(0,102,255,0.5)' }}
            >
              {event.score.home}
            </span>
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-neutral-500 text-[9px] font-bold">{event.matchMinute}'</span>
              <span className="text-neutral-600 text-xs leading-none">—</span>
            </div>
            <span
              className="score-display text-lg font-extrabold tabular-nums text-white"
              style={{ textShadow: '0 0 12px rgba(255,107,0,0.4)' }}
            >
              {event.score.away}
            </span>
          </div>

          {/* Away team */}
          <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
            <span className="text-white text-xs font-bold truncate text-right">{event.awayTeam}</span>
            <div
              className="w-6 h-6 rounded-md flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #FF6B00, #FF5500)' }}
            />
          </div>
        </div>
      </div>
    </header>
  )
}

/* ─── Bottom nav ────────────────────────────────────────────────────────────── */
function BottomNav() {
  const { state, setTab } = useStadium()
  const { activeTab } = state

  return (
    <nav
      className="flex-shrink-0 z-50 glass border-t"
      style={{ borderColor: 'rgba(45,55,72,0.8)' }}
    >
      {/* Safe area spacer for notched phones */}
      <div className="flex items-stretch h-16">
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={[
                'flex-1 flex flex-col items-center justify-center gap-0.5 relative',
                'transition-all duration-200 active:scale-95',
                active ? 'text-primary-400' : 'text-neutral-600 hover:text-neutral-400',
              ].join(' ')}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
            >
              {/* Active indicator bar */}
              <span
                className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 rounded-b-full
                           transition-all duration-300"
                style={{
                  width:      active ? '60%' : '0%',
                  background: 'linear-gradient(90deg, #0066FF, #00FF88)',
                  boxShadow:  active ? '0 0 8px rgba(0,102,255,0.6)' : 'none',
                }}
              />

              {/* Icon container */}
              <span
                className={[
                  'flex items-center justify-center w-9 h-7 rounded-xl transition-all duration-200',
                  active ? 'bg-primary-500/15' : '',
                ].join(' ')}
              >
                <Icon
                  size={active ? 21 : 20}
                  strokeWidth={active ? 2.2 : 1.8}
                  className="transition-all duration-200"
                />
              </span>

              <span className={[
                'text-[10px] font-semibold leading-none transition-all duration-200',
                active ? 'opacity-100' : 'opacity-70',
              ].join(' ')}>
                {label}
              </span>
            </button>
          )
        })}
      </div>
      {/* iOS-style home indicator spacer */}
      <div className="h-safe-bottom bg-transparent" style={{ height: 'env(safe-area-inset-bottom, 0px)' }} />
    </nav>
  )
}

/* ─── Slide transition wrapper ──────────────────────────────────────────────── */
function TabContent() {
  const { state } = useStadium()
  const { activeTab } = state

  const [displayed, setDisplayed]   = useState(activeTab)
  const [animClass, setAnimClass]   = useState('animate-fade-scale')
  const prevTabRef                  = useRef(activeTab)

  const tabOrder = TABS.map(t => t.id)

  useEffect(() => {
    if (activeTab === displayed) return

    const prevIdx = tabOrder.indexOf(prevTabRef.current)
    const nextIdx = tabOrder.indexOf(activeTab)
    const goRight = nextIdx > prevIdx

    // Exit current, then enter next
    setAnimClass(goRight ? 'tab-exit-left' : 'tab-exit-right')

    const timer = setTimeout(() => {
      setDisplayed(activeTab)
      setAnimClass(goRight ? 'animate-slide-right' : 'animate-slide-left')
      prevTabRef.current = activeTab
    }, 160)

    return () => clearTimeout(timer)
  }, [activeTab]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden">
      <div key={displayed} className={animClass} style={{ minHeight: '100%' }}>
        <TabView tabId={displayed} />
      </div>
    </div>
  )
}

/* ─── Admin banner ──────────────────────────────────────────────────────────── */
function AdminBanner() {
  const { state, toggleAdmin } = useStadium()
  if (!state.isAdmin) return null
  return (
    <div
      className="flex-shrink-0 flex items-center justify-between px-4 py-2 text-xs font-bold"
      style={{
        background: 'linear-gradient(90deg, rgba(255,107,0,0.15), rgba(255,85,0,0.1))',
        borderBottom: '1px solid rgba(255,107,0,0.3)',
        color: '#ff9633',
      }}
    >
      <div className="flex items-center gap-2">
        <Shield size={12} />
        <span>Admin Mode Active — Full venue controls enabled</span>
      </div>
      <button
        onClick={toggleAdmin}
        className="flex items-center gap-1 opacity-70 hover:opacity-100 transition-opacity"
      >
        <span>Exit</span>
        <ChevronRight size={12} />
      </button>
    </div>
  )
}

/* ─── Root shell ────────────────────────────────────────────────────────────── */
function AppShell() {
  return (
    <div
      className="flex flex-col h-screen max-w-lg mx-auto relative overflow-hidden"
      style={{ background: '#0D1117' }}
    >
      {/* Ambient background glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(ellipse 60% 30% at 20% 0%, rgba(0,102,255,0.07) 0%, transparent 70%),
            radial-gradient(ellipse 40% 20% at 80% 100%, rgba(0,255,136,0.05) 0%, transparent 60%)
          `,
        }}
      />

      <Header />
      <AdminBanner />
      <TabContent />
      <BottomNav />
    </div>
  )
}

/* ─── App entry ─────────────────────────────────────────────────────────────── */
export default function App() {
  return (
    <StadiumProvider>
      <AppShell />
    </StadiumProvider>
  )
}
