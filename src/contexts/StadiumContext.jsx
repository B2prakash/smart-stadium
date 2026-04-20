import { createContext, useContext, useReducer, useCallback } from 'react'

/* ─── Initial state ────────────────────────────────────────────────────────── */
const initialState = {
  // Event metadata
  event: {
    stadiumName:   'Thunder Dome Arena',
    homeTeam:      'Thunder City FC',
    awayTeam:      'Storm Valley United',
    kickoff:       '19:30',
    date:          new Date().toISOString().split('T')[0],
    isLive:        true,
    matchMinute:   67,
    score:         { home: 2, away: 1 },
    attendance:    42_800,
    capacity:      45_000,
  },

  // UI state
  activeTab:    'home',
  isAdmin:      false,
  sidebarOpen:  false,
  notifications: [],

  // Crowd data
  crowd: {
    sections: [
      { id: 'A', name: 'North Stand',   occupancy: 0.92, alerts: 1 },
      { id: 'B', name: 'South Stand',   occupancy: 0.78, alerts: 0 },
      { id: 'C', name: 'East Terrace',  occupancy: 0.85, alerts: 0 },
      { id: 'D', name: 'West Terrace',  occupancy: 0.61, alerts: 0 },
      { id: 'E', name: 'VIP Suite',     occupancy: 0.55, alerts: 0 },
      { id: 'F', name: 'Family Zone',   occupancy: 0.88, alerts: 1 },
    ],
    totalAlerts: 2,
    flowRate: 'normal',   // 'low' | 'normal' | 'high' | 'critical'
  },

  // Queue data
  queues: [
    { id: 'gate-1', name: 'Gate 1 — Main Entrance', wait: 4,  length: 38,  status: 'low'      },
    { id: 'gate-2', name: 'Gate 2 — North Entry',   wait: 12, length: 115, status: 'moderate' },
    { id: 'gate-3', name: 'Gate 3 — VIP Access',    wait: 1,  length: 6,   status: 'low'      },
    { id: 'gate-4', name: 'Gate 4 — South Entry',   wait: 22, length: 210, status: 'high'     },
    { id: 'wc-1',   name: 'Toilets — Block A',       wait: 3,  length: 14,  status: 'low'      },
    { id: 'wc-2',   name: 'Toilets — Block C',       wait: 8,  length: 52,  status: 'moderate' },
  ],

  // Food & beverage
  food: {
    stands: [
      { id: 'f1', name: 'The Dugout Grill',   zone: 'Block A', wait: 6,  items: 12, status: 'open',   rating: 4.5 },
      { id: 'f2', name: 'Striker Bites',      zone: 'Block B', wait: 11, items: 8,  status: 'busy',   rating: 4.2 },
      { id: 'f3', name: 'Half-Time Eats',     zone: 'Block C', wait: 3,  items: 15, status: 'open',   rating: 4.7 },
      { id: 'f4', name: 'VIP Lounge Bar',     zone: 'VIP',     wait: 2,  items: 30, status: 'open',   rating: 4.9 },
      { id: 'f5', name: 'Fan Zone Snacks',    zone: 'Block D', wait: 18, items: 6,  status: 'busy',   rating: 3.9 },
      { id: 'f6', name: 'Corner Café',        zone: 'Block E', wait: 0,  items: 10, status: 'closed', rating: 4.1 },
    ],
    promotions: [
      { id: 'p1', title: 'Half-Time Special', desc: '2-for-1 on all hot drinks', expiresMin: 23 },
      { id: 'p2', title: 'Goal Celebration',  desc: 'Free nachos on next goal!',  expiresMin: null },
    ],
  },
}

/* ─── Reducer ──────────────────────────────────────────────────────────────── */
function reducer(state, action) {
  switch (action.type) {

    case 'SET_TAB':
      return { ...state, activeTab: action.tab }

    case 'TOGGLE_ADMIN':
      return { ...state, isAdmin: !state.isAdmin }

    case 'SET_ADMIN':
      return { ...state, isAdmin: action.value }

    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen }

    case 'UPDATE_SCORE':
      return {
        ...state,
        event: {
          ...state.event,
          score: { ...state.event.score, ...action.score },
        },
      }

    case 'UPDATE_MATCH_MINUTE':
      return {
        ...state,
        event: { ...state.event, matchMinute: action.minute },
      }

    case 'UPDATE_SECTION_OCCUPANCY':
      return {
        ...state,
        crowd: {
          ...state.crowd,
          sections: state.crowd.sections.map(s =>
            s.id === action.id ? { ...s, occupancy: action.occupancy } : s
          ),
        },
      }

    case 'ADD_NOTIFICATION': {
      const note = { id: Date.now(), ...action.notification }
      return {
        ...state,
        notifications: [note, ...state.notifications].slice(0, 20),
      }
    }

    case 'DISMISS_NOTIFICATION':
      return {
        ...state,
        notifications: state.notifications.filter(n => n.id !== action.id),
      }

    case 'CLEAR_NOTIFICATIONS':
      return { ...state, notifications: [] }

    case 'UPDATE_QUEUE_WAIT':
      return {
        ...state,
        queues: state.queues.map(q =>
          q.id === action.id ? { ...q, wait: action.wait, length: action.length } : q
        ),
      }

    default:
      return state
  }
}

/* ─── Context ───────────────────────────────────────────────────────────────── */
const StadiumContext = createContext(null)

export function StadiumProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  const setTab         = useCallback(tab  => dispatch({ type: 'SET_TAB', tab }), [])
  const toggleAdmin    = useCallback(()   => dispatch({ type: 'TOGGLE_ADMIN' }), [])
  const toggleSidebar  = useCallback(()   => dispatch({ type: 'TOGGLE_SIDEBAR' }), [])
  const updateScore    = useCallback(score => dispatch({ type: 'UPDATE_SCORE', score }), [])
  const addNotification = useCallback(n   => dispatch({ type: 'ADD_NOTIFICATION', notification: n }), [])
  const dismissNotification = useCallback(id => dispatch({ type: 'DISMISS_NOTIFICATION', id }), [])

  return (
    <StadiumContext.Provider value={{ state, dispatch, setTab, toggleAdmin, toggleSidebar, updateScore, addNotification, dismissNotification }}>
      {children}
    </StadiumContext.Provider>
  )
}

export function useStadium() {
  const ctx = useContext(StadiumContext)
  if (!ctx) throw new Error('useStadium must be used inside <StadiumProvider>')
  return ctx
}
