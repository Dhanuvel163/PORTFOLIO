import type Lenis from 'lenis'
import type { VirtualScrollData } from 'lenis'

// Single Lenis instance, set by SmoothScroll. Null under reduced motion.
let instance: Lenis | null = null

export const setLenis = (l: Lenis | null) => {
  instance = l
}

export const getLenis = () => instance

/*
  Gates on the visitor's scrolling (a wheel, a touch): each sees an input before Lenis moves the page for it, and can
  take it (false), after which the page does not move for it. SmoothScroll hands every input to scrollInput.
*/
type Gate = (data: VirtualScrollData) => boolean
let gates: Gate[] = []

export const scrollInput = (data: VirtualScrollData) => gates.every((gate) => gate(data))

export function gateScroll(gate: Gate) {
  gates = gates.concat(gate)
  return () => {
    gates = gates.filter((g) => g !== gate)
  }
}

/*
  A scroll started by a click (the header's links, "See the work") glides: it sets off and lands gently, and its
  top speed is only about 1.6 times its average (ease in and out, sine). Lenis's own easing for a timed scroll
  covers half the way in its first tenth of a second, which reads as a jump. A longer trip takes longer, but
  less than in proportion: about 1.3 s to the next section, 2.5 s from the top of the page to Contact.
*/
const glide = (t: number) => (1 - Math.cos(Math.PI * t)) / 2
const glideTime = (distance: number) => Math.min(2.6, Math.max(1, 0.45 + 0.019 * Math.sqrt(distance)))

/*
  Puts the page at y at once, with no glide: a reload landing where it was (lib/place.ts). Lenis measures the page
  on a delay, and the pins may only just have made it longer, so it measures first.
*/
export function jumpTo(y: number) {
  if (instance) {
    instance.resize()
    instance.scrollTo(y, { immediate: true, force: true })
    return
  }
  window.scrollTo(0, y)
}

// A section ScrollTrigger pins stands in a spacer as long as its run, and once the page is past the run it sits at
// the spacer's foot: its stretch of the page, where a link to it goes, starts at the spacer's top.
const stretch = (el: HTMLElement) => (el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el)

// onArrive runs once the page is there; not if a hand on the wheel or the screen takes over on the way.
export function scrollToTarget(target: string | HTMLElement | number, onArrive?: () => void) {
  const el =
    typeof target === 'number' ? null : typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  const goal = el ? stretch(el) : target
  if (instance) {
    const from = instance.animatedScroll
    const to =
      typeof goal === 'number' ? goal : typeof goal === 'string' ? from : goal.getBoundingClientRect().top + from
    const distance = Math.abs(Math.min(Math.max(to, 0), instance.limit) - from)
    instance.scrollTo(goal, { duration: glideTime(distance), easing: glide, onComplete: () => onArrive?.() })
    return
  }
  if (typeof goal === 'number') window.scrollTo({ top: goal })
  else if (typeof goal !== 'string') goal.scrollIntoView()
  onArrive?.()
}
