'use client'
import { useRef } from 'react'
import { gsap, SplitText, useGSAP } from '@/lib/gsap'
import { scrollToTarget } from '@/lib/lenis'
import Magnetic from '@/components/motion/Magnetic'
import Portrait from './Portrait'

/*
  Act 1, Recognition. Device: kinetic.
  The name assembles line by line from behind a mask while the stack turns beside it,
  and the portrait above it rises from behind the name.
  Four text elements: name, one line, two actions.
*/
export default function Hero() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const intro = root.querySelectorAll<HTMLElement>('[data-intro]')
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const title = root.querySelector('h1')
        const rest = root.querySelectorAll('[data-rise]')
        const portrait = root.querySelector('[data-portrait]')
        const sink = root.querySelector('[data-portrait-sink]')
        // Resolves once the photo is loaded and decoded, so it never rises as an empty box on a slow connection.
        const photoReady = portrait?.querySelector('img')?.decode().catch(() => {})
        let split: SplitText | undefined

        document.fonts.ready.then(() => {
          if (!title) return
          // Hidden from first paint by CSS, shown here once the first frame of motion is set.
          gsap.set(rest, { autoAlpha: 0, y: 14 })
          if (portrait) gsap.set(portrait, { yPercent: 100 })
          gsap.set(intro, { visibility: 'visible', animation: 'none' })
          // The portrait rises out from behind the name's top edge as the name comes up (or when its photo arrives).
          if (portrait) {
            Promise.resolve(photoReady).then(() =>
              gsap.to(portrait, { yPercent: 0, duration: 1.6, ease: 'expo.out', delay: 0.2 }),
            )
          }
          // Split after fonts load, so line breaks match the real face.
          split = SplitText.create(title, {
            type: 'lines',
            mask: 'lines',
            linesClass: 'split-line',
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.lines, { yPercent: 110, duration: 1.25, ease: 'expo.out', stagger: 0.09, delay: 0.1 }),
          })
          gsap.to(rest, { autoAlpha: 1, y: 0, duration: 0.62, ease: 'power3.out', stagger: 0.06, delay: 0.55 })
        })

        // Leaving the hero, the portrait sinks back behind the name.
        if (sink) {
          gsap.to(sink, {
            yPercent: 40,
            ease: 'none',
            scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: true },
          })
        }

        return () => split?.revert()
      })

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(intro, { visibility: 'visible', animation: 'none' })
      })
    },
    { scope: ref },
  )

  return (
    <section
      ref={ref}
      id="top"
      className="wrap relative z-10 flex min-h-[100svh] flex-col justify-end pb-[clamp(2rem,7vh,5.5rem)] pt-28"
    >
      <Portrait />

      {/* One line at every width: "Dhanavel R." is about 9.7em wide in the expanded face, so 9vw fits inside the gutters. */}
      <h1 data-intro className="display whitespace-nowrap text-[clamp(2rem,9vw,11rem)]">
        Dhanavel R<span className="text-violet">.</span>
      </h1>

      <div data-intro className="mt-8 flex flex-col gap-7 750:mt-10 750:flex-row 750:items-end 750:justify-between">
        <p data-rise className="max-w-[34ch] text-lg leading-relaxed text-ink-soft 750:text-xl">
          Full stack developer. I design and build web, mobile and AI products, from the database up.
        </p>
        <div data-rise className="flex flex-wrap items-center gap-3">
          <Magnetic>
            <a href="mailto:dhanuram99@gmail.com" className="btn btn-primary">
              Start a project
            </a>
          </Magnetic>
          <a
            href="#work"
            className="btn btn-ghost"
            onClick={(e) => {
              e.preventDefault()
              scrollToTarget('#work')
            }}
          >
            See the work
          </a>
        </div>
      </div>
    </section>
  )
}
