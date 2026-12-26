import { prefersReducedMotion, ScrollTrigger } from '@/lib/gsap'
import { jumpTo } from '@/lib/lenis'

/*
  Where the home page lands when it opens part way down. A reload, or a step back through history that loads the
  page again, puts it back where it was; a link to one of its sections from another page (the header's, on
  /projects) puts that section at the top. Left to itself the browser gets both wrong here: it scrolls while the
  page is still short, before the pinned sections (Skills, Work) have added the length they scroll for, and lands
  thousands of pixels off. So the browser's own restore is turned off as the page is left, and the page is put in
  place once the pins are in, and again after each re-measure (fonts, load) until it has settled or the visitor
  takes over.
  A place is kept as the section the top of the screen is in and how far into it, so it holds when the screen is a
  little taller or shorter than it was (a phone's address bar), which changes how long the pins last.
*/

const KEY = 'home-place'

// Sent when the page is put in place. With motion the header shows where the page lands, as it always has after a
// reload or a link to a section; under reduced motion it has always left as on a scroll down, and still does.
export const LANDED = 'home-landed'

// The section, how far into its stretch (below), and how long its pinned run was then (0 when it was not pinned).
type Place = { id: string; into: number; run: number }

// A section's stretch of the page: its own box, or for a pinned one the spacer around it, which also holds the
// length the pin lasts.
function span(section: HTMLElement) {
  const parent = section.parentElement
  return parent && parent.classList.contains('pin-spacer') ? parent : section
}

// The length a section stays pinned for: what its spacer adds to it.
const run = (section: HTMLElement) => span(section).getBoundingClientRect().height - section.getBoundingClientRect().height

// The section the top of the screen is in, and how far into it: the page's own, then Contact, at the head of the
// footer.
function here() {
  let place: Place | null = null
  for (const section of Array.from(document.querySelectorAll<HTMLElement>('main section[id], footer section[id]'))) {
    const top = span(section).getBoundingClientRect().top
    if (top > 1) break
    place = { id: section.id, into: Math.max(0, -top), run: run(section) }
  }
  return place
}

// Where the page goes for a kept place. Through a pinned run it goes by how far through it was, as the run's length
// follows the screen's height; past it, or anywhere else, by the pixel.
function spot(place: Place) {
  const section = document.getElementById(place.id)
  if (!section) return null
  const now = run(section)
  const into = place.into < place.run ? (place.into / place.run) * now : place.into - place.run + now
  return span(section).getBoundingClientRect().top + window.scrollY + into
}

// Where the page goes for a link to a section: its top at the top of the screen, as the header's links put it.
function start(id: string) {
  const section = document.getElementById(id)
  return section ? span(section).getBoundingClientRect().top + window.scrollY : null
}

function kept(): Place | null {
  try {
    const place = JSON.parse(sessionStorage.getItem(KEY) || 'null')
    return place && typeof place.id === 'string' && typeof place.into === 'number' && typeof place.run === 'number' ? place : null
  } catch {
    return null
  }
}

const loaded = () =>
  new Promise<void>((resolve) => {
    if (document.readyState === 'complete') resolve()
    else window.addEventListener('load', () => resolve(), { once: true })
  })
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

// Any of these ends the landing, so the page is never moved from under the visitor.
const INPUTS = ['wheel', 'touchstart', 'pointerdown', 'keydown']

let landed = false

// Decided once a document, on the first home page it shows. A visit through the site's own links later on is the
// router's, which keeps places itself.
function land() {
  if (landed) return
  landed = true
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  if (!nav || new URL(nav.name).pathname !== '/') return
  // A phone that dropped the page while it was in the background loads it again when it is shown.
  const discarded = (document as Document & { wasDiscarded?: boolean }).wasDiscarded
  const again = nav.type === 'reload' || nav.type === 'back_forward' || !!discarded
  const settled = Promise.all([loaded(), document.fonts.ready]).then(frame).then(frame)
  // The browser's restore was off for this load. Once the page has settled it is on again, so steps back and
  // forward through the site keep their places (ScrollTrigger holds the setting it found, hence through it).
  if (again) settled.then(() => ScrollTrigger.clearScrollMemory('auto'))

  let target: (() => number | null) | null = null
  if (again) {
    const place = kept()
    if (place) target = () => spot(place)
  } else {
    const id = decodeURIComponent(location.hash.slice(1))
    if (id && document.getElementById(id)?.tagName === 'SECTION') target = () => start(id)
  }
  if (!target) return
  const to = target

  const go = () => {
    const y = location.pathname === '/' ? to() : null
    if (y === null || Math.abs(y - window.scrollY) < 1) return
    jumpTo(y)
    ScrollTrigger.update()
    // Land, rather than travel there: what follows the scroll with a lag (the Work rail) goes straight to its place.
    // A trigger without that lag gives 0 for its tween.
    ScrollTrigger.getAll().forEach((st) => {
      const lag = st.getTween()
      if (lag) lag.progress(1)
    })
    if (!prefersReducedMotion()) window.dispatchEvent(new Event(LANDED))
  }
  const stop = () => {
    ScrollTrigger.removeEventListener('refresh', go)
    INPUTS.forEach((type) => window.removeEventListener(type, stop, true))
  }
  go()
  ScrollTrigger.addEventListener('refresh', go)
  INPUTS.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }))
  settled.then(stop)
}

/*
  Keeps the home page's place for a reload, and lands the page (see the top). HomeMotion calls it once the
  sections' pins are in; it returns the cleanup.
*/
export function keepPlace() {
  // Leaving (a reload, or anywhere else), or perhaps leaving (a phone may drop a page it has put away): the place is
  // kept, and the browser's own restore is off for the way back. The browser decides on it from what the page it
  // leaves set, so it has to be set here and not by the page it loads.
  const leave = () => {
    const place = here()
    if (!place) return
    try {
      sessionStorage.setItem(KEY, JSON.stringify(place))
      history.scrollRestoration = 'manual'
    } catch {}
  }
  // Still here after all: on again.
  const stay = () => {
    history.scrollRestoration = 'auto'
  }
  const visibility = () => (document.visibilityState === 'hidden' ? leave() : stay())
  const shown = (e: PageTransitionEvent) => e.persisted && stay()
  window.addEventListener('pagehide', leave)
  window.addEventListener('pageshow', shown)
  document.addEventListener('visibilitychange', visibility)
  land()
  return () => {
    window.removeEventListener('pagehide', leave)
    window.removeEventListener('pageshow', shown)
    document.removeEventListener('visibilitychange', visibility)
    // Left through the site's own links: from here the router keeps the place, and an old one must not come back.
    try {
      sessionStorage.removeItem(KEY)
    } catch {}
  }
}
