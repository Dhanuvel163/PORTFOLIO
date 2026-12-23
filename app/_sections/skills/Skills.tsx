'use client'
import { useRef } from 'react'
import Image from 'next/image'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { stack, activeLayerIndex, SKILLS_OPEN_END, SKILLS_CYCLE_END } from '@/lib/stack'
import { layers } from './data'

const pad = (n: number) => String(n).padStart(2, '0')

/*
  Act 3, the peak. Device: pin + 3D.
  The longest span on the page (four viewports). The stack opens into its layers,
  then each layer slides out in turn while its tools cue in on the right,
  over a rail with one part per layer that fills as the page scrolls.
  The first layer's tools are on show from the start, so the column is whole while the stack arrives and opens.
  Reduced motion: no pin, every layer listed in plain flow, no rail.
*/
export default function Skills() {
  const ref = useRef<HTMLElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const nextRef = useRef<HTMLSpanElement>(null)
  const nextNameRef = useRef<HTMLSpanElement>(null)
  const railRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const panels = gsap.utils.toArray<HTMLElement>('[data-layer]', root)
      const fills = gsap.utils.toArray<HTMLElement>('[data-fill]', root)
      const block = panels[0]?.parentElement
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The first layer is the one the rail names while the stack opens, so it is on show from the start.
        gsap.set(panels.slice(1), { autoAlpha: 0, y: 14 })
        const setFill = fills.map((fill) => gsap.quickSetter(fill, 'scaleX'))
        let current = 0

        // The rail keeps one gap under whichever panel is on show: the block is as tall as the tallest
        // panel, so the rail rises by however much shorter this one is. A transform, so nothing else moves.
        const railY = (at: number) => (block ? panels[at].getBoundingClientRect().height - block.getBoundingClientRect().height : 0)

        // The rail's number and the next layer's name roll up into place when the layer changes.
        const roll = (el: HTMLElement | null, text: string) => {
          if (!el || el.textContent === text) return
          el.textContent = text
          gsap.fromTo(el, { yPercent: 80, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out', overwrite: true })
        }

        const show = (next: number) => {
          if (next === current) return
          gsap.to(panels[current], { autoAlpha: 0, y: -14, duration: 0.3, ease: 'power2.out', overwrite: true })
          gsap.fromTo(panels[next], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power3.out', delay: 0.08, overwrite: true })
          current = next
          const upcoming = layers[next + 1]
          roll(countRef.current, pad(next + 1))
          if (upcoming) roll(nextNameRef.current, upcoming.name)
          gsap.to(nextRef.current, { autoAlpha: upcoming ? 1 : 0, duration: 0.3, overwrite: true })
          gsap.to(railRef.current, { y: railY(next), duration: 0.55, ease: 'power3.out', delay: 0.08, overwrite: true })
        }

        const sync = (self: ScrollTrigger) => {
          stack.progress.skills = self.progress
          // Before the run starts (activeLayerIndex is -1 while the stack opens) the first layer stays on show.
          show(Math.max(activeLayerIndex(self.progress), 0))
          // Each part fills over its own layer's share of the run, so the part filling is the layer on show.
          const run = ((self.progress - SKILLS_OPEN_END) / (SKILLS_CYCLE_END - SKILLS_OPEN_END)) * layers.length
          setFill.forEach((set, i) => set(gsap.utils.clamp(0, 1, run - i)))
        }

        ScrollTrigger.create({
          trigger: root,
          start: 'top top',
          end: '+=400%',
          pin: true,
          anticipatePin: 1,
          onUpdate: sync,
          onRefresh: (self) => {
            sync(self)
            // Panel heights change with the width, so set the rail straight under the panel on show.
            gsap.set(railRef.current, { y: railY(current) })
          },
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

        <div className="flex flex-col gap-10 motion-safe:pb-[clamp(1.5rem,5vh,3.5rem)] motion-safe:800:col-span-5 motion-safe:800:col-start-8 motion-safe:800:py-[clamp(6rem,14vh,9rem)] motion-reduce:800:col-span-12">
          <h2 id="skills-title" className="display-narrow text-[clamp(1.9rem,3.4vw,3.2rem)]">
            One developer,
            <br />
            every layer.
          </h2>

          {/* The panels and the rail move as one block, so the rail keeps the same distance under the tools.
              Where the column is taller than its content (the pinned desktop face), the block sits midway
              down the room under the heading. */}
          <div className="my-auto">
            {/* With motion, the panels share one grid cell: the block is as tall as the tallest panel at this width.
                The first is on show from the start; the others stay hidden until their turn. */}
            <div className="grid gap-12 [container-type:inline-size] motion-reduce:750:grid-cols-2">
              {layers.map((layer, i) => (
                <article
                  key={layer.name}
                  data-layer
                  className={`${i > 0 ? 'motion-safe:invisible ' : ''}motion-safe:self-start motion-safe:[grid-area:1/1]`}
                >
                  {/* Sized by the panel's width, not the viewport's: "Infrastructure" is about 8em wide
                      in the expanded face, so 11.5cqi keeps the longest name inside its column. */}
                  <h3 className="display text-[clamp(2rem,11.5cqi,5rem)] text-accent-ink">{layer.name}</h3>
                  <p className="mt-4 max-w-[36ch] text-lg text-ink-soft">{layer.line}</p>
                  <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                    {layer.tools.map(({ name, logo }) => (
                      <li key={name} className="flex items-center gap-2.5 text-[0.975rem] font-medium">
                        {/* As tall as the old icons, each as wide as its own shape. The name beside it labels it. */}
                        <Image src={logo} alt="" height={20} className="h-5 w-auto" />
                        {name}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            {/* The rail: where the run of layers stands, and which layer comes next. As wide as the text above it. */}
            <div ref={railRef} className="mt-10 motion-reduce:hidden" aria-hidden="true">
              <div className="flex items-center justify-between gap-4 font-mono text-xs uppercase leading-none tracking-[0.08em] text-ink-soft">
                <span className="flex items-center gap-1.5 tabular-nums">
                  <span className="overflow-hidden py-0.5">
                    <span ref={countRef} className="block text-ink">
                      01
                    </span>
                  </span>
                  / {pad(layers.length)}
                </span>
                <span ref={nextRef} className="flex items-center gap-2">
                  Up next
                  <span className="overflow-hidden py-0.5">
                    <span ref={nextNameRef} className="block text-ink">
                      {layers[1].name}
                    </span>
                  </span>
                </span>
              </div>
              <div className="mt-3 flex gap-1.5">
                {layers.map((layer) => (
                  <span key={layer.name} className="relative h-0.5 flex-1 overflow-hidden bg-line">
                    <span data-fill className="absolute inset-0 origin-left scale-x-0 bg-accent-ink" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
