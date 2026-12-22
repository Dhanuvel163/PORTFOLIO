'use client'
import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { stack, activeLayerIndex } from '@/lib/stack'
import { layers } from './data'

/*
  Act 3, the peak. Device: pin + 3D.
  The longest span on the page (four viewports). The stack opens into its layers,
  then each layer slides out in turn while its tools cue in on the right.
  Reduced motion: no pin, every layer listed in plain flow.
*/
export default function Skills() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const panels = gsap.utils.toArray<HTMLElement>('[data-layer]', root)
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.set(panels, { autoAlpha: 0, y: 14 })
        let current = -1

        const show = (next: number) => {
          if (next === current) return
          if (current >= 0) gsap.to(panels[current], { autoAlpha: 0, y: -14, duration: 0.3, ease: 'power2.out', overwrite: true })
          if (next >= 0) gsap.fromTo(panels[next], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power3.out', delay: 0.08, overwrite: true })
          current = next
        }

        const sync = (self: ScrollTrigger) => {
          stack.progress.skills = self.progress
          show(activeLayerIndex(self.progress))
        }

        ScrollTrigger.create({
          trigger: root,
          start: 'top top',
          end: '+=400%',
          pin: true,
          anticipatePin: 1,
          onUpdate: sync,
          onRefresh: sync,
        })

        return () => {
          stack.progress.skills = 0
        }
      })
    },
    { scope: ref },
  )

  return (
    <section
      ref={ref}
      id="skills"
      aria-labelledby="skills-title"
      className="wrap relative z-10 py-[var(--section)] motion-safe:h-[100svh] motion-safe:py-0"
    >
      <div className="grid h-full gap-10 motion-safe:grid-rows-[1fr_auto] 800:grid-cols-12 motion-safe:800:grid-rows-1">
        {/* The left half belongs to the 3D stack and its floating labels. */}
        <div className="hidden motion-safe:block 800:col-span-6" aria-hidden="true" />

        <div className="flex flex-col justify-between gap-10 motion-safe:pb-[clamp(1.5rem,5vh,3.5rem)] motion-safe:800:col-span-5 motion-safe:800:col-start-8 motion-safe:800:py-[clamp(6rem,14vh,9rem)] motion-reduce:800:col-span-12">
          <h2 id="skills-title" className="display-narrow text-[clamp(1.9rem,3.4vw,3.2rem)]">
            One developer,
            <br />
            every layer.
          </h2>

          <div className="relative grid gap-12 [container-type:inline-size] motion-safe:min-h-[15rem] motion-safe:gap-0 motion-reduce:750:grid-cols-2 motion-safe:800:min-h-[19rem]">
            {layers.map((layer) => (
              <article
                key={layer.name}
                data-layer
                className="motion-safe:absolute motion-safe:inset-x-0 motion-safe:top-0 motion-safe:invisible"
              >
                {/* Sized by the panel's width, not the viewport's: "Infrastructure" is about 8em wide
                    in the expanded face, so 11.5cqi keeps the longest name inside its column. */}
                <h3 className="display text-[clamp(2rem,11.5cqi,5rem)] text-accent-ink">{layer.name}</h3>
                <p className="mt-4 max-w-[36ch] text-lg text-ink-soft">{layer.line}</p>
                <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                  {layer.tools.map(({ name, icon: Icon }) => (
                    <li key={name} className="flex items-center gap-2.5 text-[0.975rem] font-medium">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                      {name}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <p className="text-ink-soft">Written in JavaScript, TypeScript, Python and Ruby.</p>
        </div>
      </div>
    </section>
  )
}
