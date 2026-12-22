'use client'
import Image from 'next/image'
import { useRef } from 'react'
import { gsap, SplitText, useGSAP } from '@/lib/gsap'
import { LAYERS, stack } from '@/lib/stack'

/*
  Act 2, Trust. Device: text scrub (not pinned).
  The statement lights up word by word as it crosses the viewport. A word that names a layer of
  the stack takes the accent while it is being read, and the 3D stack lights that same layer.
  The facts carry the scrub on: each rule draws across and its row lights up.
  The stack drifts to the right edge and turns side-on, out of the way.
*/

const FACTS = [
  { term: '15 projects', detail: 'Shipped for companies and clients, from enterprise SaaS to landing pages.' },
  { term: 'CoverAI', detail: 'My own product, on the web and in Chrome.' },
  { term: 'Freelance', detail: 'Open to new projects and collaborations.' },
]

// Statement scrub timing, in timeline seconds: a new word starts every WORD_GAP and takes WORD_LIGHT.
const WORD_GAP = 0.1
const WORD_LIGHT = 0.5

export default function About() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', (self) => {
        const statement = root.querySelector<HTMLElement>('[data-statement]')
        if (!statement) return

        // Split once the fonts are in, inside this context so it is undone with everything else.
        const lightStatement = self.add('lightStatement', () => {
          const split = SplitText.create(statement, { type: 'words', wordsClass: 'will-change-[opacity]' })
          const tl = gsap.timeline({
            defaults: { ease: 'none', duration: WORD_LIGHT },
            scrollTrigger: { trigger: statement, start: 'top 82%', end: 'bottom 48%', scrub: true },
          })
          tl.fromTo(split.words, { opacity: 0.16 }, { opacity: 1, stagger: WORD_GAP }, 0)

          // Layer words in reading order, with the moment each starts to light.
          const marks = split.words.flatMap((word, i) => {
            const el = word.closest<HTMLElement>('[data-layer]') ?? word.querySelector<HTMLElement>('[data-layer]')
            const layer = LAYERS.findIndex((name) => name === el?.dataset.layer)
            return el && layer >= 0 ? [{ el, layer, at: i * WORD_GAP }] : []
          })
          // Each hands the accent on once the next starts to light and it has lit fully itself; the last keeps it.
          marks.forEach((m, n) => {
            tl.fromTo(m.el, { '--lit': 0 }, { '--lit': 1 }, m.at)
            const next = marks[n + 1]
            if (next) tl.to(m.el, { '--lit': 0 }, Math.max(next.at, m.at + WORD_LIGHT))
          })
          // The stack follows the word once it is half lit.
          tl.eventCallback('onUpdate', () => {
            const t = tl.time()
            stack.aboutLayer = marks.reduce((layer, m) => (t >= m.at + WORD_LIGHT / 2 ? m.layer : layer), -1)
          })

          return () => {
            split.revert()
            stack.aboutLayer = -1
          }
        })
        document.fonts.ready.then(() => {
          if (!self.isReverted) lightStatement()
        })

        // Facts: the rule draws across, then the term and its line light up.
        root.querySelectorAll<HTMLElement>('[data-fact]').forEach((row) => {
          gsap
            .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: row, start: 'top 94%', end: 'top 64%', scrub: true } })
            .fromTo(row, { '--rule': 0 }, { '--rule': 1, duration: 1 }, 0)
            .fromTo(row.querySelectorAll('dt, dd'), { opacity: 0.16 }, { opacity: 1, duration: 0.6, stagger: 0.2 }, 0.2)
        })

        gsap.from(root.querySelectorAll('[data-in]'), {
          autoAlpha: 0,
          y: 14,
          duration: 0.62,
          ease: 'power3.out',
          scrollTrigger: { trigger: root.querySelector('[data-facts]'), start: 'top 85%', once: true },
        })
      })
    },
    { scope: ref },
  )

  return (
    <section ref={ref} id="about" aria-label="About" className="wrap relative z-10 py-[var(--section)]">
      <p data-statement className="display-narrow max-w-[19ch] text-[clamp(2rem,5vw,4.9rem)] 1000:max-w-[21ch]">
        I build the whole stack. <span data-layer="Interface">Interfaces</span> people enjoy using,{' '}
        <span data-layer="Services">APIs</span> that hold up, <span data-layer="Data">data</span> that stays
        clean, and <span data-layer="Intelligence">AI</span> that does real work.
      </p>

      <div data-facts className="mt-20 750:mt-28">
        {/* Hidden where the hero shows the portrait (Portrait.tsx), so each screen shows one photo. */}
        <div data-in className="relative mb-14 aspect-[4/5] w-[min(16rem,60vw)] overflow-hidden rounded-[6px] 750:mb-20 [@media(min-width:1000px)_and_(min-aspect-ratio:9/10)]:hidden">
          <Image
            src="/images/dhanavel.jpg"
            alt="Portrait of Dhanavel R"
            fill
            sizes="(min-width: 427px) 256px, 60vw"
            className="object-cover"
          />
        </div>
        <dl>
          {FACTS.map((f) => (
            <div
              data-fact
              key={f.term}
              className="relative grid gap-3 py-7 before:absolute before:inset-x-0 before:top-0 before:h-px before:origin-left before:bg-line before:content-[''] before:[transform:scaleX(var(--rule,1))] 750:grid-cols-12 750:items-baseline 750:gap-x-10 750:py-9"
            >
              <dt className="display-narrow text-[clamp(1.9rem,3.6vw,3.25rem)] leading-none 750:col-span-6">{f.term}</dt>
              <dd className="max-w-[40ch] text-ink-soft 750:col-span-5 750:col-start-8 750:text-lg">{f.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
