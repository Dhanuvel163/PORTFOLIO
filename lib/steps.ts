import type { VirtualScrollData } from 'lenis'
import { ScrollTrigger } from './gsap'
import { gateScroll, getLenis } from './lenis'

/*
  A run of stops down the page that it moves through one at a time (Skills' layers). One scroll, however big (a
  turn of the wheel, a swipe on a trackpad or a screen, a key), takes the page to the next stop along, and the page
  rests only on a stop.
  - From a stop, a scroll glides to the next one. What is left of the same gesture (the other notches of one turn of
    a wheel, the long tail of a trackpad's swipe) is spent there, so it moves one stop and no more.
  - Coming into the run from either side, the page stops at the stop it reaches first, whatever speed it had.
  - Past either end it scrolls as it always does.
  - Left between two stops some other way (a fling on a touch screen, the scrollbar, a resize), it glides to the
    nearest once it is still.
  Wheel and touch come through Lenis's gate (lib/lenis.ts), keys here. Without Lenis (reduced motion) nothing is
  stepped. Returns the cleanup.
*/

const QUIET = 180 // ms without input that ends a gesture
const PULL = 24 // px a finger pulls before the page steps
const NEAR = 2 // px from a stop that count as on it

// Out of the input at once, settling gently: as long as the move, up to 0.85s.
const timeFor = (distance: number) => Math.min(0.85, Math.max(0.35, 0.3 + distance / 1100))
const settleEase = (t: number) => 1 - Math.pow(1 - t, 3)

// Keys that scroll the page, and which way.
const KEYS: Record<string, number> = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }

export function scrollSteps(stops: () => number[]) {
  let glideUntil = 0
  let heading = 0 // the stop it is gliding to
  const gliding = () => performance.now() < glideUntil
  let locked = false // the gesture that made the last step is still going
  let lastTime = 0
  let lastSize = 0
  let touching = false
  let touch: { free: boolean; pulled: number; stepped: boolean } | null = null

  const glide = (to: number) => {
    const lenis = getLenis()
    if (!lenis) return
    const time = timeFor(Math.abs(to - lenis.animatedScroll))
    glideUntil = performance.now() + time * 1000 + 60
    heading = to
    lenis.scrollTo(to, { duration: time, easing: settleEase, onComplete: () => (glideUntil = 0) })
  }
  // Where the page is going: the stop it is gliding to, or where Lenis is taking it (which, on a glide, Lenis gives
  // as wherever the glide has got to).
  const going = () => {
    const lenis = getLenis()
    return gliding() || !lenis ? heading : lenis.targetScroll
  }

  // The next stop from y in a direction, or undefined past the end of the run.
  const next = (y: number, dir: number) => {
    const s = stops()
    return dir > 0 ? s.find((v) => v > y + NEAR) : s.reverse().find((v) => v < y - NEAR)
  }
  const inside = (y: number) => {
    const s = stops()
    return s.length > 0 && y > s[0] - NEAR && y < s[s.length - 1] + NEAR
  }

  // One scroll of the page by a wheel or a key: true if it is spent here (a step, or more of the gesture that made
  // one), false if the page scrolls for it as usual.
  const take = (dir: number, size: number, fresh: boolean) => {
    const s = stops()
    if (!getLenis() || !s.length) return false
    const y = going()
    if (!inside(y)) {
      // Outside the run the page scrolls as usual, unless this would carry it in, or onto the run's end: then it
      // stops there, and the rest of the gesture is spent.
      const above = y < s[0]
      const end = above ? s[0] : s[s.length - 1]
      if (dir > 0 ? above && y + size > end - NEAR : !above && y - size < end + NEAR) {
        locked = true
        glide(end)
        return true
      }
      locked = false
      return false
    }
    if (gliding() || (locked && !fresh)) return true
    const to = next(y, dir)
    // Off an end of the run: the page scrolls on, out of it.
    if (to === undefined) {
      locked = false
      return false
    }
    locked = true
    glide(to)
    return true
  }

  const gate = ({ deltaX, deltaY, event }: VirtualScrollData) => {
    if (event.type === 'wheel') {
      // A pinch (zoom) or a sideways swipe is not a scroll down the page.
      if (event.ctrlKey || Math.abs(deltaX) > Math.abs(deltaY) || !deltaY) return true
      // A new gesture, rather than more of the last: after a pause, or a push harder than the fading tail of a
      // trackpad's swipe.
      const now = performance.now()
      const size = Math.abs(deltaY)
      const fresh = now - lastTime > QUIET || size > lastSize * 1.6 + 3
      lastTime = now
      lastSize = size
      if (!take(Math.sign(deltaY), size, fresh)) return true
      if (event.cancelable) event.preventDefault()
      return false
    }
    if (event.type === 'touchstart') {
      touching = true
      touch = null
      return true
    }
    if (event.type === 'touchend') {
      touching = false
      const taken = touch !== null && !touch.free
      touch = null
      // Lenis stops whatever scroll is under way when a finger lets go; not a step this touch made.
      return !taken
    }
    if (event.type !== 'touchmove' || !getLenis()) return true
    // A touch's first move decides it: in the run, the page does not follow the finger but steps once it has pulled
    // far enough; outside the run, or off an end of it, the page scrolls with the finger as usual.
    if (!touch) {
      const y = going()
      touch = { free: !deltaY || !inside(y) || next(y, Math.sign(deltaY)) === undefined, pulled: 0, stepped: false }
    }
    if (touch.free) return true
    if (event.cancelable) event.preventDefault()
    touch.pulled += deltaY
    if (!touch.stepped && !gliding() && Math.abs(touch.pulled) > PULL) {
      touch.stepped = true
      const to = next(going(), Math.sign(touch.pulled))
      if (to !== undefined) glide(to)
    }
    return false
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
    let dir = KEYS[e.key]
    if (!dir) return
    if (e.key === ' ' && e.shiftKey) dir = -1
    else if (e.shiftKey) return
    // Keys a control uses itself are left to it.
    const el = e.target instanceof Element ? e.target : null
    if (el?.closest('input, textarea, select, [contenteditable]')) return
    if (e.key === ' ' && el?.closest('a, button, summary, [role="button"]')) return
    const size = e.key.indexOf('Arrow') === 0 ? 40 : window.innerHeight * 0.9
    if (take(dir, size, true)) e.preventDefault()
  }

  // Left between two stops, it glides to the nearest once it is still.
  let timer = 0
  const settle = () => {
    const lenis = getLenis()
    const s = stops()
    if (!lenis || !s.length) return
    if (touching || gliding() || lenis.isScrolling) {
      later()
      return
    }
    const y = lenis.animatedScroll
    if (!inside(y)) return
    const near = s.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a))
    if (Math.abs(near - y) > NEAR) glide(near)
  }
  const later = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(settle, QUIET)
  }

  const ungate = gateScroll(gate)
  window.addEventListener('keydown', onKey)
  window.addEventListener('scroll', later, { passive: true })
  ScrollTrigger.addEventListener('refresh', later)
  return () => {
    ungate()
    window.clearTimeout(timer)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('scroll', later)
    ScrollTrigger.removeEventListener('refresh', later)
  }
}
