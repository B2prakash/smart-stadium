import { useState, useEffect, useReducer, useCallback, useRef } from 'react'
import {
  ShoppingCart, Plus, Minus, X, Truck, MapPin,
  CheckCircle2, Clock, ChevronRight, ChevronDown,
  CreditCard, Wallet, Smartphone, Search,
  ArrowLeft, Package, Zap, Star, Filter,
} from 'lucide-react'
import { MENU_ITEMS, CATEGORIES, VENDORS, BADGE_INFO } from '../data/menuData'

/* ─── Cart persistence ────────────────────────────────────────────────────── */
const LS_KEY = 'stadium-cart-v1'
function loadCart() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || {} } catch { return {} }
}
function saveCart(cart) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(cart)) } catch {}
}

/* ─── Cart reducer ────────────────────────────────────────────────────────── */
function cartReducer(state, action) {
  let next
  switch (action.type) {
    case 'ADD':
      next = { ...state, [action.id]: (state[action.id] || 0) + 1 }
      break
    case 'REMOVE':
      next = { ...state, [action.id]: Math.max(0, (state[action.id] || 0) - 1) }
      if (next[action.id] === 0) delete next[action.id]
      break
    case 'CLEAR':
      next = {}
      break
    default:
      return state
  }
  saveCart(next)
  return next
}

/* ─── Order status machine ────────────────────────────────────────────────── */
const ORDER_STAGES = [
  { id: 'received',   label: 'Order Received',           icon: CheckCircle2 },
  { id: 'preparing',  label: 'Preparing your order',     icon: Zap          },
  { id: 'ready',      label: 'Ready',                    icon: Package      },
  { id: 'completed',  label: 'Completed',                icon: Star         },
]

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
const fmt = (n) => `£${n.toFixed(2)}`
const cartTotal = (cart) =>
  Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = MENU_ITEMS.find(m => m.id === id)
    return sum + (item ? item.price * qty : 0)
  }, 0)
const cartCount = (cart) => Object.values(cart).reduce((s, n) => s + n, 0)

/* ─── Badge chip ──────────────────────────────────────────────────────────── */
function Badge({ badgeId }) {
  const info = BADGE_INFO[badgeId]
  if (!info) return null
  return (
    <span
      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold"
      style={{ background: info.bg, color: info.color, border: `1px solid ${info.color}33` }}
    >
      {info.emoji} {info.label}
    </span>
  )
}

/* ─── Menu item card ──────────────────────────────────────────────────────── */
function MenuCard({ item, qty, onAdd, onRemove }) {
  const vendor = VENDORS.find(v => v.id === item.vendor)

  return (
    <div
      className="rounded-2xl overflow-hidden transition-all duration-200"
      style={{
        background: 'rgba(22,27,34,0.97)',
        border: qty > 0 ? '1px solid rgba(0,102,255,0.4)' : '1px solid rgba(45,55,72,0.45)',
        boxShadow: qty > 0
          ? '0 0 16px rgba(0,102,255,0.1), inset 0 1px 0 rgba(255,255,255,0.05)'
          : 'inset 0 1px 0 rgba(255,255,255,0.03)',
      }}
    >
      {/* Hero emoji banner */}
      <div
        className="flex items-center justify-center text-4xl relative"
        style={{
          height: 72,
          background: 'linear-gradient(135deg, rgba(28,34,48,0.9), rgba(22,27,34,0.97))',
          borderBottom: '1px solid rgba(45,55,72,0.3)',
        }}
      >
        {item.emoji}
        {item.popular && (
          <span
            className="absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded-full"
            style={{ background: 'rgba(255,107,0,0.18)', color: '#FF6B00', border: '1px solid rgba(255,107,0,0.3)' }}
          >
            🔥 Popular
          </span>
        )}
        {qty > 0 && (
          <div
            className="absolute top-2 left-2 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold"
            style={{ background: '#0066FF', color: '#fff', boxShadow: '0 0 8px rgba(0,102,255,0.5)' }}
          >
            {qty}
          </div>
        )}
      </div>

      <div className="p-3">
        {/* Name + price */}
        <div className="flex items-start justify-between gap-2 mb-1">
          <span className="text-white font-bold text-sm leading-tight flex-1">{item.name}</span>
          <span
            className="font-extrabold text-sm tabular-nums flex-shrink-0"
            style={{ color: '#00FF88' }}
          >
            {fmt(item.price)}
          </span>
        </div>

        {/* Description */}
        <p className="text-neutral-500 text-[10px] leading-relaxed mb-2 truncate-2">{item.description}</p>

        {/* Meta row: calories + vendor */}
        <div className="flex items-center gap-2 mb-2">
          {item.calories > 0 && (
            <span className="text-neutral-600 text-[9px]">{item.calories} kcal</span>
          )}
          {vendor && (
            <span className="text-neutral-600 text-[9px]">{vendor.emoji} {vendor.name}</span>
          )}
        </div>

        {/* Dietary badges */}
        {item.badges.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2.5">
            {item.badges.map(b => <Badge key={b} badgeId={b} />)}
          </div>
        )}

        {/* Add / qty controls */}
        {qty === 0 ? (
          <button
            onClick={() => onAdd(item.id)}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl font-bold text-xs
                       transition-all duration-150 active:scale-95"
            style={{
              background: 'linear-gradient(135deg, #0066FF, #0052CC)',
              color: '#fff',
              boxShadow: '0 0 12px rgba(0,102,255,0.25)',
            }}
          >
            <Plus size={12} /> Add to Cart
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onRemove(item.id)}
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-150 active:scale-90"
              style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}
            >
              <Minus size={13} />
            </button>
            <span className="flex-1 text-center font-extrabold text-white tabular-nums">{qty}</span>
            <button
              onClick={() => onAdd(item.id)}
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-150 active:scale-90"
              style={{ background: 'rgba(0,102,255,0.15)', border: '1px solid rgba(0,102,255,0.35)', color: '#3385ff' }}
            >
              <Plus size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Cart Drawer ─────────────────────────────────────────────────────────── */
function CartDrawer({ cart, onAdd, onRemove, onClose, onCheckout }) {
  const items  = Object.entries(cart).map(([id, qty]) => ({ item: MENU_ITEMS.find(m => m.id === id), qty })).filter(x => x.item)
  const total  = cartTotal(cart)
  const count  = cartCount(cart)
  const TAX    = 0.08
  const subtotal = total
  const tax      = total * TAX
  const grand    = subtotal + tax

  if (count === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 py-16 px-6">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center animate-float"
          style={{ background: 'rgba(28,34,48,0.8)', border: '1px solid rgba(45,55,72,0.5)' }}
        >
          <ShoppingCart size={24} className="text-neutral-600" />
        </div>
        <div className="text-center">
          <p className="text-neutral-300 font-bold">Your cart is empty</p>
          <p className="text-neutral-600 text-xs mt-1">Add something from the menu to get started</p>
        </div>
        <button onClick={onClose} className="btn-primary btn-sm">Browse Menu</button>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-2">
        <div className="flex flex-col gap-2">
          {items.map(({ item, qty }) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-xl p-3"
              style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}
            >
              <span className="text-2xl flex-shrink-0">{item.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-white font-bold text-xs leading-tight truncate">{item.name}</div>
                <div className="text-neutral-500 text-[10px]">{fmt(item.price)} each</div>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  onClick={() => onRemove(item.id)}
                  className="w-6 h-6 rounded-lg flex items-center justify-center"
                  style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171' }}
                >
                  <Minus size={10} />
                </button>
                <span className="text-white font-extrabold text-sm tabular-nums w-4 text-center">{qty}</span>
                <button
                  onClick={() => onAdd(item.id)}
                  className="w-6 h-6 rounded-lg flex items-center justify-center"
                  style={{ background: 'rgba(0,102,255,0.12)', border: '1px solid rgba(0,102,255,0.25)', color: '#3385ff' }}
                >
                  <Plus size={10} />
                </button>
              </div>
              <span className="text-secondary-400 font-extrabold text-xs tabular-nums flex-shrink-0 w-12 text-right">
                {fmt(item.price * qty)}
              </span>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div
          className="rounded-xl mt-3 p-3"
          style={{ background: 'rgba(22,27,34,0.8)', border: '1px solid rgba(45,55,72,0.4)' }}
        >
          {[
            { label: 'Subtotal', value: fmt(subtotal), muted: true },
            { label: `Tax (${(TAX*100).toFixed(0)}%)`, value: fmt(tax), muted: true },
          ].map(row => (
            <div key={row.label} className="flex justify-between text-xs py-1">
              <span className="text-neutral-500">{row.label}</span>
              <span className="text-neutral-400 tabular-nums">{row.value}</span>
            </div>
          ))}
          <div className="border-t border-[#2D3748] mt-1 pt-2 flex justify-between">
            <span className="text-white font-bold text-sm">Total</span>
            <span className="font-extrabold text-sm tabular-nums" style={{ color: '#00FF88' }}>{fmt(grand)}</span>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-[#1C2230]">
        <button
          onClick={() => onCheckout(grand)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all duration-200 active:scale-98"
          style={{ background: 'linear-gradient(135deg, #00FF88, #00CC70)', color: '#0D1117', boxShadow: '0 0 16px rgba(0,255,136,0.3)' }}
        >
          <ShoppingCart size={15} />
          Checkout · {fmt(grand)}
        </button>
      </div>
    </div>
  )
}

/* ─── Checkout Flow ───────────────────────────────────────────────────────── */
const PAYMENT_METHODS = [
  { id: 'card',   label: 'Credit / Debit Card', Icon: CreditCard },
  { id: 'wallet', label: 'Apple / Google Pay',  Icon: Smartphone },
  { id: 'cash',   label: 'Pay at Counter',      Icon: Wallet     },
]

function CheckoutFlow({ cart, total, onBack, onPlaceOrder }) {
  const [deliveryMode, setDeliveryMode] = useState('seat')   // 'seat' | 'pickup'
  const [seatInput,    setSeatInput]    = useState('')
  const [pickupPoint,  setPickupPoint]  = useState('gate-a')
  const [payment,      setPayment]      = useState('card')
  const [step,         setStep]         = useState(1)        // 1 = review, 2 = delivery, 3 = payment

  const items = Object.entries(cart)
    .map(([id, qty]) => ({ item: MENU_ITEMS.find(m => m.id === id), qty }))
    .filter(x => x.item)

  const canProceed = step === 2
    ? (deliveryMode === 'seat' ? seatInput.trim() !== '' : true)
    : true

  function handleNext() {
    if (step < 3) setStep(s => s + 1)
    else onPlaceOrder({ deliveryMode, seatInput, pickupPoint, payment })
  }

  const stepLabels = ['Review', 'Delivery', 'Payment']

  return (
    <div className="flex flex-col h-full">
      {/* Step indicator */}
      <div className="flex items-center gap-0 px-4 pt-3 pb-4 border-b border-[#1C2230]">
        {stepLabels.map((label, i) => {
          const idx    = i + 1
          const done   = idx < step
          const active = idx === step
          return (
            <div key={label} className="flex items-center flex-1">
              <div
                className="flex flex-col items-center gap-0.5 flex-1"
                style={{ opacity: active ? 1 : done ? 0.7 : 0.4 }}
              >
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-extrabold"
                  style={{
                    background: active ? '#0066FF' : done ? '#00FF88' : 'rgba(45,55,72,0.6)',
                    color: active ? '#fff' : done ? '#0D1117' : '#64748B',
                    boxShadow: active ? '0 0 8px rgba(0,102,255,0.4)' : 'none',
                  }}
                >
                  {done ? '✓' : idx}
                </div>
                <span className="text-[9px] font-semibold" style={{ color: active ? '#66a3ff' : '#475569' }}>{label}</span>
              </div>
              {i < stepLabels.length - 1 && (
                <div className="h-px flex-1 mx-1" style={{ background: done ? '#00FF88' : 'rgba(45,55,72,0.5)' }} />
              )}
            </div>
          )
        })}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">

        {/* Step 1: Review */}
        {step === 1 && (
          <div className="flex flex-col gap-3 animate-fade-scale">
            <h3 className="text-white font-bold text-sm">Your Order</h3>
            {items.map(({ item, qty }) => (
              <div key={item.id} className="flex items-center gap-3 rounded-xl p-3"
                style={{ background: 'rgba(28,34,48,0.7)', border: '1px solid rgba(45,55,72,0.4)' }}
              >
                <span className="text-xl flex-shrink-0">{item.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-white font-semibold text-xs truncate">{item.name}</div>
                  <div className="text-neutral-500 text-[10px]">×{qty}</div>
                </div>
                <span className="text-secondary-400 font-bold text-xs tabular-nums">{fmt(item.price * qty)}</span>
              </div>
            ))}
            <div className="flex justify-between pt-2">
              <span className="text-neutral-400 text-sm">Total</span>
              <span className="text-secondary-400 font-extrabold text-sm">{fmt(total)}</span>
            </div>
          </div>
        )}

        {/* Step 2: Delivery */}
        {step === 2 && (
          <div className="flex flex-col gap-4 animate-fade-scale">
            <h3 className="text-white font-bold text-sm">How would you like it?</h3>
            {/* Toggle */}
            <div className="flex rounded-xl p-1 gap-1" style={{ background: 'rgba(22,27,34,0.9)', border: '1px solid rgba(45,55,72,0.4)' }}>
              {[
                { id: 'seat',   label: 'Deliver to Seat', Icon: Truck },
                { id: 'pickup', label: 'I\'ll Pick Up',   Icon: MapPin },
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setDeliveryMode(opt.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition-all duration-200"
                  style={{
                    background:   deliveryMode === opt.id ? 'linear-gradient(135deg, rgba(0,102,255,0.25), rgba(0,82,204,0.2))' : 'transparent',
                    color:        deliveryMode === opt.id ? '#66a3ff' : '#475569',
                    border:       deliveryMode === opt.id ? '1px solid rgba(0,102,255,0.35)' : '1px solid transparent',
                    boxShadow:    deliveryMode === opt.id ? '0 0 10px rgba(0,102,255,0.15)' : 'none',
                  }}
                >
                  <opt.Icon size={12} />
                  {opt.label}
                </button>
              ))}
            </div>

            {deliveryMode === 'seat' ? (
              <div>
                <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-2">
                  Your Seat Number
                </label>
                <input
                  value={seatInput}
                  onChange={e => setSeatInput(e.target.value)}
                  placeholder="e.g. Section C · Row 12 · Seat 7"
                  className="w-full px-4 py-3 rounded-xl text-sm font-medium text-neutral-100"
                  style={{ background: 'rgba(28,34,48,0.9)', border: '1px solid rgba(45,55,72,0.6)', outline: 'none' }}
                  onFocus={e => { e.target.style.borderColor='#0066FF'; e.target.style.boxShadow='0 0 0 2px rgba(0,102,255,0.2)' }}
                  onBlur={e  => { e.target.style.borderColor='rgba(45,55,72,0.6)'; e.target.style.boxShadow='none' }}
                />
                <p className="text-neutral-600 text-[10px] mt-1.5">Delivery usually takes 10–15 minutes</p>
              </div>
            ) : (
              <div>
                <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-2">
                  Pickup Location
                </label>
                <div className="flex flex-col gap-2">
                  {[
                    { id: 'gate-a', label: 'Collection Point — Gate A', sub: 'Near Section A, Level 1' },
                    { id: 'gate-b', label: 'Collection Point — Gate B', sub: 'Near Section E, Level 2' },
                    { id: 'vip',    label: 'VIP Collection Desk',       sub: 'Level 4 only' },
                  ].map(pt => (
                    <button
                      key={pt.id}
                      onClick={() => setPickupPoint(pt.id)}
                      className="flex items-center gap-3 p-3 rounded-xl text-left transition-all"
                      style={{
                        background: pickupPoint === pt.id ? 'rgba(0,255,136,0.08)' : 'rgba(28,34,48,0.7)',
                        border: `1px solid ${pickupPoint === pt.id ? 'rgba(0,255,136,0.35)' : 'rgba(45,55,72,0.4)'}`,
                      }}
                    >
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: pickupPoint === pt.id ? 'rgba(0,255,136,0.15)' : 'rgba(45,55,72,0.3)' }}
                      >
                        <MapPin size={12} style={{ color: pickupPoint === pt.id ? '#00FF88' : '#475569' }} />
                      </div>
                      <div>
                        <div className="text-white text-xs font-semibold">{pt.label}</div>
                        <div className="text-neutral-500 text-[9px]">{pt.sub}</div>
                      </div>
                      {pickupPoint === pt.id && <CheckCircle2 size={13} className="text-secondary-400 ml-auto" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Payment */}
        {step === 3 && (
          <div className="flex flex-col gap-4 animate-fade-scale">
            <h3 className="text-white font-bold text-sm">Payment Method</h3>
            <div className="flex flex-col gap-2">
              {PAYMENT_METHODS.map(pm => (
                <button
                  key={pm.id}
                  onClick={() => setPayment(pm.id)}
                  className="flex items-center gap-3 p-4 rounded-xl transition-all"
                  style={{
                    background: payment === pm.id ? 'rgba(0,102,255,0.10)' : 'rgba(28,34,48,0.7)',
                    border: `1px solid ${payment === pm.id ? 'rgba(0,102,255,0.4)' : 'rgba(45,55,72,0.4)'}`,
                    boxShadow: payment === pm.id ? '0 0 12px rgba(0,102,255,0.12)' : 'none',
                  }}
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: payment === pm.id ? 'rgba(0,102,255,0.2)' : 'rgba(45,55,72,0.3)', border: `1px solid ${payment === pm.id ? 'rgba(0,102,255,0.3)' : 'transparent'}` }}
                  >
                    <pm.Icon size={16} style={{ color: payment === pm.id ? '#3385ff' : '#475569' }} />
                  </div>
                  <span className={`text-sm font-semibold ${payment === pm.id ? 'text-white' : 'text-neutral-400'}`}>
                    {pm.label}
                  </span>
                  {payment === pm.id && <CheckCircle2 size={14} className="text-primary-400 ml-auto" />}
                </button>
              ))}
            </div>
            <div className="rounded-xl p-3 mt-1" style={{ background: 'rgba(0,255,136,0.06)', border: '1px solid rgba(0,255,136,0.2)' }}>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-400">Total to pay</span>
                <span className="text-secondary-400 font-extrabold">{fmt(total)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-[#1C2230] flex gap-2">
        <button
          onClick={() => step > 1 ? setStep(s => s - 1) : onBack()}
          className="flex items-center gap-1.5 px-4 py-3 rounded-xl text-sm font-semibold text-neutral-400
                     border border-[#2D3748] bg-surface-overlay hover:border-[#475569] transition-all"
        >
          <ArrowLeft size={14} />
          {step > 1 ? 'Back' : 'Cart'}
        </button>
        <button
          onClick={handleNext}
          disabled={!canProceed}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all active:scale-98 disabled:opacity-40 disabled:pointer-events-none"
          style={{ background: step === 3 ? 'linear-gradient(135deg,#00FF88,#00CC70)' : 'linear-gradient(135deg,#0066FF,#0052CC)', color: step === 3 ? '#0D1117' : '#fff', boxShadow: step === 3 ? '0 0 14px rgba(0,255,136,0.3)' : '0 0 14px rgba(0,102,255,0.3)' }}
        >
          {step === 3 ? <><CheckCircle2 size={14} />Place Order</> : <>{step === 1 ? 'Continue' : 'Confirm'}<ChevronRight size={14} /></>}
        </button>
      </div>
    </div>
  )
}

/* ─── Order Tracker ───────────────────────────────────────────────────────── */
function OrderTracker({ order, onDone }) {
  const [stageIdx, setStageIdx] = useState(0)
  const [elapsed,  setElapsed]  = useState(0)
  const TOTAL_SECS = order.deliveryMode === 'seat' ? 12 * 60 : 8 * 60

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(e => {
        const next = e + 5
        // advance stage every 25% progress
        const pct = next / TOTAL_SECS
        if (pct >= 1)        setStageIdx(3)
        else if (pct >= 0.6) setStageIdx(2)
        else if (pct >= 0.2) setStageIdx(1)
        return Math.min(next, TOTAL_SECS)
      })
    }, 5000)
    return () => clearInterval(interval)
  }, [TOTAL_SECS])

  const remaining = Math.max(0, TOTAL_SECS - elapsed)
  const remMins   = Math.ceil(remaining / 60)
  const pct       = Math.min(100, (elapsed / TOTAL_SECS) * 100)
  const isDone    = stageIdx >= 3

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 pt-6 pb-4">

        {/* Order number */}
        <div
          className="rounded-2xl p-4 mb-6 text-center"
          style={{ background: 'linear-gradient(135deg, rgba(0,255,136,0.10), rgba(22,27,34,0.97))', border: '1px solid rgba(0,255,136,0.3)', boxShadow: '0 0 24px rgba(0,255,136,0.08)' }}
        >
          <div className="text-neutral-500 text-[10px] font-bold uppercase tracking-widest mb-1">Order Confirmed</div>
          <div
            className="font-mono font-extrabold text-xl"
            style={{ color: '#00FF88', textShadow: '0 0 12px rgba(0,255,136,0.4)' }}
          >
            #{order.number}
          </div>
          {order.deliveryMode === 'seat' && (
            <div className="text-neutral-400 text-xs mt-1">Delivering to {order.seatInput}</div>
          )}
        </div>

        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex justify-between mb-1.5">
            <span className="text-neutral-400 text-xs font-semibold">Progress</span>
            {!isDone && <span className="text-neutral-400 text-xs tabular-nums">~{remMins} min{remMins !== 1 ? 's' : ''} remaining</span>}
          </div>
          <div className="h-2 rounded-full" style={{ background: 'rgba(45,55,72,0.5)' }}>
            <div
              className="h-2 rounded-full transition-all duration-1000"
              style={{ width: `${pct}%`, background: isDone ? 'linear-gradient(90deg,#00FF88,#00CC70)' : 'linear-gradient(90deg,#0066FF,#00FF88)', boxShadow: '0 0 8px rgba(0,255,136,0.3)' }}
            />
          </div>
        </div>

        {/* Stage timeline */}
        <div className="relative">
          <div className="absolute left-[19px] top-5 bottom-5 w-px" style={{ background: 'linear-gradient(180deg,rgba(0,102,255,0.3),rgba(0,255,136,0.2),transparent)' }} />
          <div className="flex flex-col gap-4">
            {ORDER_STAGES.map((stage, i) => {
              const done    = i < stageIdx
              const active  = i === stageIdx
              const pending = i > stageIdx
              return (
                <div key={stage.id} className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 relative z-10 transition-all duration-500"
                    style={{
                      background: done ? 'rgba(0,255,136,0.15)' : active ? 'rgba(0,102,255,0.18)' : 'rgba(28,34,48,0.8)',
                      border: done ? '1px solid rgba(0,255,136,0.4)' : active ? '1px solid rgba(0,102,255,0.4)' : '1px solid rgba(45,55,72,0.4)',
                      boxShadow: active ? '0 0 12px rgba(0,102,255,0.3)' : 'none',
                    }}
                  >
                    <stage.icon
                      size={16}
                      style={{ color: done ? '#00FF88' : active ? '#3385ff' : '#334155' }}
                      className={active && !isDone ? 'animate-pulse' : ''}
                    />
                  </div>
                  <div className="flex-1">
                    <div
                      className={`text-sm font-bold transition-colors duration-300 ${done ? 'text-secondary-400' : active ? 'text-white' : 'text-neutral-600'}`}
                    >
                      {stage.label}
                      {active && !isDone && <span className="ml-1 text-neutral-500 text-xs animate-pulse">…</span>}
                    </div>
                    {done && (
                      <div className="text-neutral-600 text-[10px]">Done</div>
                    )}
                    {active && i === 1 && !isDone && (
                      <div className="text-neutral-500 text-[10px]">
                        {order.deliveryMode === 'seat' ? 'Your food is being prepared right now' : 'Head to your collection point soon'}
                      </div>
                    )}
                    {active && i === 2 && (
                      <div className="text-secondary-400 text-[10px] font-semibold">
                        {order.deliveryMode === 'seat' ? 'On its way to your seat!' : 'Waiting at the counter for you'}
                      </div>
                    )}
                  </div>
                  {done && <CheckCircle2 size={14} className="text-secondary-400 flex-shrink-0" />}
                </div>
              )
            })}
          </div>
        </div>

        {isDone && (
          <div
            className="rounded-2xl p-4 mt-6 text-center animate-fade-scale"
            style={{ background: 'rgba(0,255,136,0.08)', border: '1px solid rgba(0,255,136,0.3)' }}
          >
            <div className="text-2xl mb-2">🎉</div>
            <div className="text-secondary-400 font-extrabold text-base">Order Complete!</div>
            <div className="text-neutral-400 text-xs mt-1">Enjoy the match and your food.</div>
          </div>
        )}
      </div>

      {isDone && (
        <div className="p-4 border-t border-[#1C2230]">
          <button onClick={onDone} className="w-full py-3 rounded-xl font-bold text-sm text-white transition-all" style={{ background: 'linear-gradient(135deg,#0066FF,#0052CC)', boxShadow: '0 0 14px rgba(0,102,255,0.25)' }}>
            Back to Menu
          </button>
        </div>
      )}
    </div>
  )
}

/* ─── Sliding drawer shell ────────────────────────────────────────────────── */
function Drawer({ open, title, onClose, children }) {
  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 transition-opacity duration-300"
        style={{ background: 'rgba(0,0,0,0.65)', opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none', backdropFilter: open ? 'blur(3px)' : 'none' }}
        onClick={onClose}
      />
      {/* Panel */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 flex flex-col rounded-t-3xl overflow-hidden transition-transform duration-300 ease-spring"
        style={{
          maxWidth: 512, margin: '0 auto',
          height: '85vh',
          background: '#0D1117',
          border: '1px solid rgba(45,55,72,0.6)',
          boxShadow: '0 -20px 60px rgba(0,0,0,0.6)',
          transform: open ? 'translateY(0)' : 'translateY(100%)',
        }}
      >
        {/* Drag handle */}
        <div className="flex-shrink-0 flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#1C2230]">
          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-[#2D3748]" />
          <span className="text-white font-bold text-sm pt-1">{title}</span>
          <button onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors">
            <X size={14} className="text-neutral-500" />
          </button>
        </div>
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>
      </div>
    </>
  )
}

/* ─── Main FoodOrdering component ────────────────────────────────────────── */
export default function FoodOrdering() {
  const [cart,        dispatch]      = useReducer(cartReducer, null, loadCart)
  const [activeVendor, setVendor]    = useState('all')
  const [activeCat,    setCat]       = useState('all')
  const [search,       setSearch]    = useState('')
  const [drawerMode,   setDrawer]    = useState(null)  // null | 'cart' | 'checkout' | 'tracking'
  const [checkoutTotal, setTotal]    = useState(0)
  const [order,        setOrder]     = useState(null)
  const searchRef = useRef(null)

  const count = cartCount(cart)

  const filtered = MENU_ITEMS.filter(item => {
    const matchVendor = activeVendor === 'all' || item.vendor === activeVendor
    const matchCat    = activeCat    === 'all' || item.category === activeCat
    const matchSearch = !search || item.name.toLowerCase().includes(search.toLowerCase()) ||
                        item.description.toLowerCase().includes(search.toLowerCase())
    return matchVendor && matchCat && matchSearch
  })

  const handleAdd    = useCallback(id => dispatch({ type: 'ADD',    id }), [])
  const handleRemove = useCallback(id => dispatch({ type: 'REMOVE', id }), [])

  function handleCheckout(total) {
    setTotal(total)
    setDrawer('checkout')
  }

  function handlePlaceOrder(details) {
    const num = `TD-${Math.floor(10000 + Math.random() * 90000)}`
    setOrder({ number: num, ...details })
    dispatch({ type: 'CLEAR' })
    setDrawer('tracking')
  }

  function handleOrderDone() {
    setOrder(null)
    setDrawer(null)
  }

  // Determine current drawer title
  const drawerTitle =
    drawerMode === 'cart'     ? `Cart (${count} item${count !== 1 ? 's' : ''})` :
    drawerMode === 'checkout' ? 'Checkout' :
    drawerMode === 'tracking' ? 'Order Status' : ''

  return (
    <div className="flex flex-col h-full bg-surface-base">

      {/* ── Top search bar ── */}
      <div
        className="flex-shrink-0 px-3 pt-3 pb-2"
        style={{ borderBottom: '1px solid rgba(45,55,72,0.4)' }}
      >
        <div className="flex gap-2 mb-3">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: 'rgba(28,34,48,0.9)', border: '1px solid rgba(45,55,72,0.5)' }}
          >
            <Search size={13} className="text-neutral-600 flex-shrink-0" />
            <input
              ref={searchRef}
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search menu…"
              className="flex-1 bg-transparent text-neutral-100 text-sm outline-none placeholder-neutral-600"
            />
            {search && <button onClick={() => setSearch('')}><X size={12} className="text-neutral-500" /></button>}
          </div>
          {/* Cart FAB inline */}
          <button
            onClick={() => setDrawer('cart')}
            className="relative flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-150 active:scale-90"
            style={{
              background: count > 0 ? 'linear-gradient(135deg,#0066FF,#0052CC)' : 'rgba(28,34,48,0.9)',
              border:     count > 0 ? '1px solid transparent' : '1px solid rgba(45,55,72,0.5)',
              boxShadow:  count > 0 ? '0 0 14px rgba(0,102,255,0.3)' : 'none',
            }}
          >
            <ShoppingCart size={16} style={{ color: count > 0 ? '#fff' : '#475569' }} />
            {count > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-[9px] font-extrabold flex items-center justify-center"
                style={{ background: '#00FF88', color: '#0D1117', boxShadow: '0 0 8px rgba(0,255,136,0.6)' }}
              >
                {count > 9 ? '9+' : count}
              </span>
            )}
          </button>
        </div>

        {/* Vendor selector */}
        <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          <button
            onClick={() => setVendor('all')}
            className="flex-shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all"
            style={{
              background: activeVendor === 'all' ? 'rgba(0,102,255,0.18)' : 'rgba(28,34,48,0.7)',
              border:     activeVendor === 'all' ? '1px solid rgba(0,102,255,0.4)' : '1px solid rgba(45,55,72,0.4)',
              color:      activeVendor === 'all' ? '#66a3ff' : '#64748B',
            }}
          >
            🏟️ All Vendors
          </button>
          {VENDORS.map(v => (
            <button
              key={v.id}
              onClick={() => setVendor(v.id)}
              className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all"
              style={{
                background: activeVendor === v.id ? 'rgba(0,102,255,0.18)' : 'rgba(28,34,48,0.7)',
                border:     activeVendor === v.id ? '1px solid rgba(0,102,255,0.4)' : '1px solid rgba(45,55,72,0.4)',
                color:      activeVendor === v.id ? '#66a3ff' : '#64748B',
              }}
            >
              {v.emoji} {v.name}
            </button>
          ))}
        </div>
      </div>

      {/* ── Category tabs ── */}
      <div className="flex-shrink-0 flex gap-1.5 px-3 py-2 overflow-x-auto" style={{ scrollbarWidth: 'none', borderBottom: '1px solid rgba(45,55,72,0.3)' }}>
        <button
          onClick={() => setCat('all')}
          className="flex-shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all"
          style={{ background: activeCat === 'all' ? 'rgba(255,107,0,0.15)' : 'transparent', border: activeCat === 'all' ? '1px solid rgba(255,107,0,0.35)' : '1px solid transparent', color: activeCat === 'all' ? '#ff9633' : '#64748B' }}
        >
          All
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => setCat(cat.id)}
            className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all"
            style={{ background: activeCat === cat.id ? 'rgba(255,107,0,0.15)' : 'transparent', border: activeCat === cat.id ? '1px solid rgba(255,107,0,0.35)' : '1px solid transparent', color: activeCat === cat.id ? '#ff9633' : '#64748B' }}
          >
            {cat.emoji} {cat.name}
          </button>
        ))}
      </div>

      {/* ── Menu grid ── */}
      <div className="flex-1 overflow-y-auto px-3 py-3 pb-28">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <span className="text-3xl">🔍</span>
            <p className="text-neutral-400 font-semibold text-sm">Nothing matches "{search}"</p>
            <button onClick={() => { setSearch(''); setCat('all'); setVendor('all') }} className="text-primary-400 text-xs font-semibold">Clear filters</button>
          </div>
        ) : (
          <>
            <div className="text-neutral-600 text-[10px] font-semibold mb-2 uppercase tracking-wider">
              {filtered.length} item{filtered.length !== 1 ? 's' : ''}
              {search ? ` for "${search}"` : ''}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {filtered.map(item => (
                <MenuCard
                  key={item.id}
                  item={item}
                  qty={cart[item.id] || 0}
                  onAdd={handleAdd}
                  onRemove={handleRemove}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* ── Drawers ── */}
      <Drawer open={drawerMode === 'cart'} title={drawerTitle} onClose={() => setDrawer(null)}>
        <CartDrawer
          cart={cart}
          onAdd={handleAdd}
          onRemove={handleRemove}
          onClose={() => setDrawer(null)}
          onCheckout={handleCheckout}
        />
      </Drawer>

      <Drawer open={drawerMode === 'checkout'} title={drawerTitle} onClose={() => setDrawer('cart')}>
        <CheckoutFlow
          cart={cart}
          total={checkoutTotal}
          onBack={() => setDrawer('cart')}
          onPlaceOrder={handlePlaceOrder}
        />
      </Drawer>

      <Drawer open={drawerMode === 'tracking'} title={drawerTitle} onClose={() => {}}>
        {order && (
          <OrderTracker order={order} onDone={handleOrderDone} />
        )}
      </Drawer>
    </div>
  )
}
