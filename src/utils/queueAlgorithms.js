/* ─── Queue algorithms & simulation ─────────────────────────────────────── */

// Seeded pseudo-random for reproducible variance patterns
function seededRandom(seed) {
  const x = Math.sin(seed + 1) * 43758.5453
  return x - Math.floor(x)
}

/**
 * Estimates wait time in seconds with realistic variance.
 *
 * Model: base = position × avgServiceTime
 *        add  service-time variance (±30%)
 *        add  burst factor when queue is nearly full
 *
 * @param {number} position        1-based position in queue
 * @param {number} avgServiceSecs  average seconds per person served
 * @param {number} currentLength   total queue length (used for burst calc)
 * @param {number} capacity        max queue capacity
 * @param {number} seed            for reproducible variance per tick
 * @returns {number} estimated wait in seconds
 */
export function estimateWaitSeconds(position, avgServiceSecs, currentLength, capacity, seed = 0) {
  if (position <= 0) return 0

  // Per-slot variance: ±30% of service time
  let accumulated = 0
  for (let i = 1; i <= position; i++) {
    const noise   = (seededRandom(seed + i * 7.3) - 0.5) * 0.6  // [-0.3, +0.3]
    const slotTime = avgServiceSecs * (1 + noise)
    accumulated   += Math.max(slotTime, avgServiceSecs * 0.4)     // floor at 40%
  }

  // Burst penalty: crowded queues move slower due to congestion behaviour
  const fillRatio = currentLength / capacity
  const burstMult = fillRatio > 0.8 ? 1 + (fillRatio - 0.8) * 1.5 : 1

  return Math.round(accumulated * burstMult)
}

/**
 * Formats seconds into the most natural human phrase.
 * Avoids robotic "3 minute(s)" — outputs what a friend would say.
 */
export function formatWait(seconds) {
  if (seconds <= 0)  return 'any second now'
  if (seconds < 60)  return 'less than a minute'
  const mins = Math.round(seconds / 60)
  if (mins === 1)    return 'about a minute'
  if (mins < 5)      return `just ${mins} minutes`
  if (mins < 10)     return `around ${mins} minutes`
  if (mins < 20)     return `about ${mins} minutes`
  return `roughly ${mins} minutes`
}

/**
 * Advance a queue by one service tick.
 * Returns updated queue state + optional event string.
 *
 * Rules:
 * - One person served every avgServiceSecs (± jitter)
 * - Small random arrivals unless queue is full
 * - Occasional burst arrivals (half-time effect)
 *
 * @param {Object} queue   { length, capacity, avgServiceSecs, ... }
 * @param {number} tick    monotonic tick counter
 * @returns {{ length, served, arrived, event }}
 */
export function advanceQueue(queue, tick) {
  const { length, capacity, avgServiceSecs } = queue

  // Decide if a service event fires this tick (5 s tick vs service time)
  const tickInterval   = 5                                         // seconds per tick
  const serviceProb    = tickInterval / Math.max(avgServiceSecs, 1)
  const jitteredProb   = serviceProb * (0.85 + seededRandom(tick * 13.7 + queue.id.charCodeAt(0)) * 0.3)
  const served         = Math.random() < jitteredProb ? 1 : 0

  // Arrivals: baseline trickle + occasional burst
  const baseFill   = length / capacity
  const maxArrival = baseFill < 0.9 ? (capacity > 15 ? 2 : 1) : 0
  const isBurst    = seededRandom(tick * 3.1 + queue.id.charCodeAt(0) * 17) > 0.88
  const arrivalRaw = isBurst
    ? Math.floor(seededRandom(tick * 5.9) * 3) + 1
    : Math.floor(seededRandom(tick * 2.3 + 1) * (maxArrival + 1))
  const arrived    = Math.min(arrivalRaw, capacity - length + served)  // never overflow

  const newLength  = Math.max(0, Math.min(capacity, length - served + arrived))

  let event = null
  if (served && length === 1)          event = 'served_last'
  else if (served && isBurst)          event = 'burst_arrival'
  else if (newLength >= capacity * 0.9) event = 'near_full'

  return { length: newLength, served, arrived, event }
}

/**
 * Derives a status label from queue fill ratio.
 */
export function queueStatus(length, capacity) {
  const ratio = length / capacity
  if (ratio === 0)     return 'empty'
  if (ratio < 0.4)     return 'available'
  if (ratio < 0.75)    return 'busy'
  if (ratio < 1)       return 'almost_full'
  return 'full'
}

/**
 * Returns the right status colours + label for the current status.
 */
export function statusStyle(status) {
  return {
    empty:       { label: 'Empty',       color: '#64748B', bg: 'rgba(100,116,139,0.12)', border: 'rgba(100,116,139,0.25)', dot: '#64748B' },
    available:   { label: 'Available',   color: '#00FF88', bg: 'rgba(0,255,136,0.10)',   border: 'rgba(0,255,136,0.28)',   dot: '#00FF88' },
    busy:        { label: 'Busy',        color: '#F59E0B', bg: 'rgba(245,158,11,0.12)',  border: 'rgba(245,158,11,0.30)',  dot: '#F59E0B' },
    almost_full: { label: 'Almost Full', color: '#FF6B00', bg: 'rgba(255,107,0,0.12)',   border: 'rgba(255,107,0,0.30)',   dot: '#FF6B00' },
    full:        { label: 'Full',        color: '#EF4444', bg: 'rgba(239,68,68,0.12)',   border: 'rgba(239,68,68,0.30)',   dot: '#EF4444' },
  }[status] ?? { label: 'Unknown', color: '#64748B', bg: 'transparent', border: 'transparent', dot: '#64748B' }
}

/**
 * Generates a short alphanumeric ticket code.
 * Format: 2-letter location prefix + 6 random chars
 */
export function generateTicketCode(locationId) {
  const prefix = locationId.slice(0, 2).toUpperCase()
  const chars  = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const body   = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  return `${prefix}-${body.slice(0,3)}-${body.slice(3)}`
}

/* ─── Humanized notification copy ────────────────────────────────────────── */
// Written conversationally — these read like texts from a helpful friend,
// not automated system alerts. Each variant pool prevents repetition.

const COPY = {
  // When position drops to exactly 1
  youreNext: [
    "You're up next — head over now! 🎉",
    "Almost your turn, start making your way over.",
    "One more person ahead of you — won't be long!",
    "You're next in line. Get ready!",
  ],

  // When position is 2–3
  almostThere: [
    (n) => `Just ${n} ${n === 1 ? 'person' : 'people'} ahead of you now.`,
    (n) => `Getting close! Only ${n} more before you.`,
    (n) => `Nearly there — ${n} people to go.`,
    (n) => `${n === 2 ? 'Two' : 'Three'} more and you're up!`,
  ],

  // When it's actually their turn
  served: [
    "It's your turn — go right ahead! ✅",
    "Step right up, you're being served now.",
    "You're on! Head to the front.",
    "Your turn has arrived — enjoy! 🙌",
  ],

  // When someone joins a busy queue
  joinedBusy: [
    (wait) => `You're in! The wait's ${wait} — we'll keep you posted.`,
    (wait) => `Queued up. Estimated wait is ${wait}, check back soon.`,
    (wait) => `Got your spot. About ${wait} to go — hang tight!`,
  ],

  // When someone joins an empty / short queue
  joinedShort: [
    "You're practically there — hardly anyone ahead!",
    "Great timing, the queue's really short right now.",
    "Lucky you — almost no wait at all.",
  ],

  // Queue moving faster than expected
  movingFast: [
    "Good news — the queue is moving faster than expected!",
    "Things are speeding up, you'll be served sooner.",
    "Queue's flying — won't be long now.",
  ],

  // Queue slowed down
  slowdown: [
    "Slight hold-up — things have slowed a little. Thanks for your patience.",
    "There's a small delay, but you're still moving forward.",
    "Bit of a queue forming — shouldn't be too long.",
  ],
}

/**
 * Returns a humanized notification string for a given event.
 * Uses a tick seed to avoid showing the same variant twice in a row.
 */
export function getNotificationCopy(event, { position, wait, tick = 0 } = {}) {
  const pick = (arr) => arr[tick % arr.length]

  switch (event) {
    case 'next':
      return pick(COPY.youreNext)

    case 'almost': {
      const templates = COPY.almostThere
      return pick(templates)(position)
    }

    case 'served':
      return pick(COPY.served)

    case 'joined_busy':
      return pick(COPY.joinedBusy)(wait)

    case 'joined_short':
      return pick(COPY.joinedShort)

    case 'moving_fast':
      return pick(COPY.movingFast)

    case 'slowdown':
      return pick(COPY.slowdown)

    default:
      return null
  }
}
