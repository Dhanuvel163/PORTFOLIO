'use client'
import { useRef } from 'react'
import Image from 'next/image'
import { gsap, ScrollTrigger, SplitText, useGSAP } from '@/lib/gsap'
import { stack, activeLayerIndex, SKILLS_OPEN_END, SKILLS_CYCLE_END } from '@/lib/stack'
import { keepKerning } from '@/lib/kerning'
import { PAST } from '@/lib/roll'
import { scrollSteps } from '@/lib/steps'
import { layers } from './data'

const pad = (n: number) => String(n).padStart(2, '0')

/*
  Act 3, the peak. Device: pin + 3D.
  The longest span on the page (four viewports). The stack opens into its layers,
  then each layer slides out in turn while its panel comes up on the right: the name rolls over letter by
  letter, and the tools drop into a two-column table whose rules draw in under them, each logo popping.
  One scroll moves one layer (lib/steps.ts): the page rests only where a layer is all the way out.
  Above the panel, a rail with one part per layer fills as the layers come out and names the layer to come.
  Everything in the column keeps its place from layer to layer; only what is in it changes.
  The first layer's panel is on show from the start, so the column is whole while the stack arrives and opens.
  Reduced motion: no pin, every layer listed in plain flow, no rail.
*/
export default function Skills() {
  const ref = useRef<HTMLElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const nextRef = useRef<HTMLSpanElement>(null)
  const nextNameRef = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const panels = gsap.utils.toArray<HTMLElement>('[data-layer]', root)
      const fills = gsap.utils.toArray<HTMLElement>('[data-fill]', root)
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Each name is split into letters, which roll through the name's own box: it fades out at its top and
        // foot (.soft-clip), so they come and go through soft edges. The split loses the kerning between them,
        // which goes back once the display face is in.
        const names = panels.map((panel) => panel.querySelector('h3') as HTMLElement)
        const splits = names.map((name) => SplitText.create(name, { type: 'chars' }))
        let live = true
        document.fonts.ready.then(() => {
          if (live) splits.forEach((split, i) => keepKerning(names[i], split.chars as HTMLElement[]))
        })
        const parts = panels.map((panel, i) => ({
          panel,
          chars: splits[i].chars,
          line: panel.querySelector('[data-line]'),
          tools: gsap.utils.toArray<HTMLElement>('[data-tool]', panel),
          logos: gsap.utils.toArray<HTMLElement>('[data-logo]', panel),
          rules: gsap.utils.toArray<HTMLElement>('[data-rule]', panel),
        }))
        type Part = (typeof parts)[number]

        // The first layer is the one the rail names while the stack opens, so it is on show from the start.
        gsap.set(panels.slice(1), { autoAlpha: 0 })
        const setFill = fills.map((fill) => gsap.quickSetter(fill, 'scaleX'))
        let current = 0

        // Leaving: the letters roll up out of the name's box, the rest lifts away, then the panel hides once its
        // last letter is out, so no letter is cut off on its way.
        const leave = ({ panel, chars, line, tools, rules }: Part) => {
          gsap.to(chars, { yPercent: -PAST, duration: 0.3, ease: 'power2.in', stagger: 0.012, overwrite: true })
          gsap.to([line, ...tools], { autoAlpha: 0, y: -8, duration: 0.26, ease: 'power2.in', stagger: 0.015, overwrite: true })
          gsap.to(rules, { autoAlpha: 0, duration: 0.26, overwrite: true })
          gsap.set(panel, { autoAlpha: 0, delay: Math.max(0.34, 0.3 + 0.012 * (chars.length - 1)), overwrite: true })
        }

        // Arriving: the letters roll up into place one after another, the line follows, the rules draw in
        // under each row and the tools drop in, each logo popping.
        const enter = ({ panel, chars, line, tools, logos, rules }: Part) => {
          gsap.set(panel, { autoAlpha: 1, overwrite: true })
          gsap.fromTo(chars, { yPercent: PAST }, { yPercent: 0, duration: 0.75, ease: 'expo.out', stagger: 0.028, delay: 0.14, overwrite: true })
          gsap.fromTo(line, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', delay: 0.24, overwrite: true })
          gsap.fromTo(rules, { autoAlpha: 1, scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'power3.inOut', stagger: 0.07, delay: 0.2, overwrite: true })
          gsap.fromTo(tools, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power3.out', stagger: 0.06, delay: 0.3, overwrite: true })
          gsap.fromTo(logos, { scale: 0.3, rotate: -35 }, { scale: 1, rotate: 0, duration: 0.7, ease: 'back.out(2.4)', stagger: 0.06, delay: 0.32, overwrite: true })
        }

        // The rail's number and the next layer's name roll up into place when the layer changes.
        const roll = (el: HTMLElement | null, text: string) => {
          if (!el || el.textContent === text) return
          el.textContent = text
          gsap.fromTo(el, { yPercent: 80, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out', overwrite: true })
        }

        const show = (next: number) => {
          if (next === current) return
          leave(parts[current])
          enter(parts[next])
          current = next
          const upcoming = layers[next + 1]
          roll(countRef.current, pad(next + 1))
          if (upcoming) roll(nextNameRef.current, upcoming.name)
          gsap.to(nextRef.current, { autoAlpha: upcoming ? 1 : 0, duration: 0.3, overwrite: true })
        }

        const sync = (self: ScrollTrigger) => {
          stack.progress.skills = self.progress
          // Before the run starts (activeLayerIndex is -1 while the stack opens) the first layer stays on show.
          show(Math.max(activeLayerIndex(self.progress), 0))
          // Each part fills as its layer comes out and is full once it is out, so where the page rests the parts
          // filled are the layers seen so far.
          const run = ((self.progress - SKILLS_OPEN_END) / (SKILLS_CYCLE_END - SKILLS_OPEN_END)) * layers.length
          setFill.forEach((set, i) => set(gsap.utils.clamp(0, 1, run - i + 0.5)))
        }

        const pin = ScrollTrigger.create({
          trigger: root,
          start: 'top top',
          end: '+=400%',
          pin: true,
          anticipatePin: 1,
          onUpdate: sync,
          onRefresh: sync,
        })

        // The page's stops: where each layer is all the way out, the middle of its share of the run.
        const unstep = scrollSteps(() =>
          layers.map((_, i) => {
            const at = SKILLS_OPEN_END + ((i + 0.5) / layers.length) * (SKILLS_CYCLE_END - SKILLS_OPEN_END)
            return pin.start + at * (pin.end - pin.start)
          }),
        )

        return () => {
          unstep()
          live = false
          stack.progress.skills = 0
          splits.forEach((split) => split.revert())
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
        <div data-stack-window className="hidden motion-safe:block 800:col-span-6" aria-hidden="true" />

        {/* On the pinned desktop face the column's parts sit together, centred on the stack's height. */}
        <div className="flex flex-col motion-safe:pb-[clamp(1.5rem,5vh,3.5rem)] motion-safe:800:col-span-5 motion-safe:800:col-start-8 motion-safe:800:justify-center motion-safe:800:py-[clamp(6rem,14vh,9rem)] motion-reduce:800:col-span-12">
          <h2 id="skills-title" className="display-narrow text-[clamp(1.9rem,3.4vw,3.2rem)]">
            One developer,
            <br />
            every layer.
          </h2>

          {/* The rail: where the run of layers stands, and which layer comes next. It heads the panel and
              never moves; one part per layer, as wide as the column. */}
          <div className="mt-5 motion-reduce:hidden 800:mt-8" aria-hidden="true">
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

          {/* With motion, the panels share one grid cell: the block is as tall as the tallest panel at this width,
              and every panel's table starts at the same height (each line keeps room for two lines).
              The first is on show from the start; the others stay hidden until their turn. */}
          <div className="mt-5 grid gap-12 [container-type:inline-size] motion-reduce:mt-10 800:mt-8 motion-reduce:750:grid-cols-2">
            {layers.map((layer, i) => (
              <article
                key={layer.name}
                data-layer
                className={`${i > 0 ? 'motion-safe:invisible ' : ''}motion-safe:self-start motion-safe:[grid-area:1/1]`}
              >
                {/* Sized by the panel's width, not the viewport's: "Infrastructure" is about 8em wide
                    in the expanded face, so 11.5cqi keeps the longest name inside its column. The letters roll
                    through the box's soft top and foot (.soft-clip). */}
                <h3 className="display soft-clip text-[clamp(2rem,11.5cqi,5rem)] text-accent-ink">
                  {layer.name}
                </h3>
                <p data-line className="mt-2.5 max-w-[36ch] text-lg text-ink-soft motion-safe:min-h-[3.5rem] 800:mt-3.5">
                  {layer.line}
                </p>
                {/* Two columns with a rule under each row; an odd last tool takes the whole row. */}
                <ul className="mt-4 grid grid-cols-2 border-t border-line 800:mt-6">
                  {layer.tools.map(({ name, logo }) => (
                    <li key={name} className="relative py-2 even:pl-5 800:py-3.5 [&:last-child:nth-child(odd)]:col-span-2">
                      <span data-tool className="flex items-center gap-2.5 text-[0.975rem] font-medium">
                        {/* As tall as the old icons, each as wide as its own shape. The name beside it labels it. */}
                        <span className="tool-logo flex shrink-0">
                          <Image data-logo src={logo} alt="" height={20} className="h-5 w-auto" />
                        </span>
                        {name}
                      </span>
                      <span data-rule aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px origin-left bg-line" />
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
