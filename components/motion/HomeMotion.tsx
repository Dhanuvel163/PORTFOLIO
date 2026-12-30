'use client'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { STACK_WIDE_QUERY, stack, type StackProgress } from '@/lib/stack'
import { keepPlace } from '@/lib/place'

const NIGHT = {
  '--bg': '#0e0c13',
  '--ink': '#efedf3',
  '--ink-soft': '#a9a3b8',
  '--line': 'rgba(239, 237, 243, 0.14)',
  '--accent-ink': '#b47cff',
}
const PAPER = {
  '--bg': '#efedf3',
  '--ink': '#0e0c13',
  '--ink-soft': '#57506a',
  '--line': 'rgba(14, 12, 19, 0.14)',
  '--accent-ink': '#7a03cc',
}

/*
  Page-level scroll wiring for the home page. Rendered after every section,
  so the pins those sections create are already in place when these triggers measure.
*/
export default function HomeMotion() {
  useGSAP(() => {
    const html = document.documentElement
    const mm = gsap.matchMedia()

    /*
      Ground drift: dark for the opening acts, light for work and product, dark again to close, following the scroll
      across each band. Wide screens only. On a phone every change of these variables restyles the whole page and
      redraws the screen (about 50 ms each time on a mid-range phone), which stalled the scroll and the 3D fold under
      it, so a phone keeps the dark ground from top to bottom.
    */
    const drift = (trigger: string, from: object, to: object) =>
      gsap.fromTo(html, { ...from }, {
        ...to,
        ease: 'none',
        immediateRender: false,
        scrollTrigger: { trigger, start: 'top 68%', end: 'top 32%', scrub: true },
      })

    mm.add(`(prefers-reduced-motion: no-preference) and ${STACK_WIDE_QUERY}`, () => {
      drift('#work', NIGHT, PAPER)
      drift('#contact', PAPER, NIGHT)
    })

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Feed the 3D stack.
      const track = (key: keyof StackProgress, trigger: string, start: string, end: string) =>
        ScrollTrigger.create({
          trigger,
          start,
          end,
          onUpdate: (self) => (stack.progress[key] = self.progress),
          onRefresh: (self) => (stack.progress[key] = self.progress),
        })
      track('about', '#about', 'top bottom', 'top 15%')
      track('skillsIn', '#skills', 'top bottom', 'top top')
      track('skillsOut', '#work', 'top bottom', 'top 25%')
      track('contact', '#contact', 'top bottom', 'top 10%')
      // Over one screen's height, so the progress is the share of a screen scrolled since the footer's links, under
      // the Contact act, came in.
      track('contactOut', '#footer-end', 'top bottom', 'top top')

      return () => {
        gsap.set(html, { clearProps: Object.keys(NIGHT).join(',') })
        Object.keys(stack.progress).forEach((k) => (stack.progress[k as keyof StackProgress] = 0))
      }
    })

    // Reduced motion: no drift, each act paints its own ground instead (wide screens; a phone stays dark, as above).
    mm.add(`(prefers-reduced-motion: reduce) and ${STACK_WIDE_QUERY}`, () => {
      const flip = (trigger: string, endTrigger: string) =>
        ScrollTrigger.create({
          trigger,
          endTrigger,
          start: 'top 50%',
          end: 'bottom 50%',
          onToggle: (self) => gsap.set(html, self.isActive ? PAPER : NIGHT),
        })
      flip('#work', '#product')
    })

    // Fonts change line lengths, so measure again once they are in.
    document.fonts.ready.then(() => ScrollTrigger.refresh())

    // A reload, or a link to one of the sections, lands where it should now that the pins are in.
    return keepPlace()
  })

  return null
}
