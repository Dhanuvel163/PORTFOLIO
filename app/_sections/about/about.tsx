'use client'
import Image from 'next/image'
import { useRef } from 'react'
import { gsap, ScrollTrigger, SplitText, useGSAP } from '@/lib/gsap'
import { LAYERS, STACK_WIDE_QUERY, stack, stackPoses } from '@/lib/stack'
import { ChartToken, ResponseToken, ScreenToken, TypingToken } from './StatementTokens'
import { PlatformBadges, ProjectFan, StatusPill } from './FactArt'

/*
  Act 2, Trust. Device: text scrub (not pinned).
  The statement lights up word by word as it crosses the viewport. A word that names a layer of
  the stack takes the accent while it is being read, the small piece of UI set before it grows in,
  and the 3D stack lights that same layer.
  The facts carry the scrub on: each rule draws across and its term and line light up, with a piece
  of product UI beside each term. Where the stack waits beside them (wide screens), it then plays
  with their lines: as the skills act rises, the stack sets off for it and passes behind them, and
  each word hops as it goes over, catching the stack's violet and landing brighter than it waited.
  On phones the stack arrives from above the screen instead, so the lines only light with their rows.
*/

const FACTS = [
  { term: '15 projects', detail: 'Shipped for companies and clients, from enterprise SaaS to landing pages.', art: <ProjectFan /> },
  { term: 'Nami', detail: 'My own expense tracker, on the web and Android.', art: <PlatformBadges /> },
  { term: 'Freelance', detail: 'Open to new projects and collaborations.', art: <StatusPill /> },
]

// Statement scrub timing, in timeline seconds: a new word starts every WORD_GAP and takes WORD_LIGHT.
const WORD_GAP = 0.1
const WORD_LIGHT = 0.5

// How the inner parts of each statement token enter once its word starts to light.
const PART_FROM: Record<string, gsap.TweenVars> = {
  screen: { yPercent: 45, opacity: 0 },
  response: { clipPath: 'inset(0% 100% 0% 0%)' },
  chart: { clipPath: 'inset(0% 100% 0% 0%)' },
}
const PART_TO: Record<string, gsap.TweenVars> = {
  screen: { yPercent: 0, opacity: 1 },
  response: { clipPath: 'inset(0% 0% 0% 0%)' },
  chart: { clipPath: 'inset(0% 0% 0% 0%)' },
}

// The fact lines play behind the stack: each word starts SWEEP_LEAD of the stack's trip before the
// stack's middle reaches it, takes SWEEP_SOFT of the trip to hop, and rises HOP% of its height.
const SWEEP_LEAD = 0.06
const SWEEP_SOFT = 0.12
const HOP = 38

// The status pill's label roll, as the hero's button does it.
const ROLL = { duration: 0.45, ease: 'power3.out', overwrite: true }

// Loops (the typing dots, the status ping) only run while their part of the page is on screen.
const liveWhileVisible = (el: Element | null) =>
  el &&
  ScrollTrigger.create({
    trigger: el,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => el.toggleAttribute('data-live', self.isActive),
  })

export default function About() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const mm = gsap.matchMedia()
      mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: STACK_WIDE_QUERY }, (self) => {
        const { motion, wide } = self.conditions ?? {}
        if (!motion) return
        const statement = root.querySelector<HTMLElement>('[data-statement]')
        if (!statement) return
        // The fonts can arrive after this run has been undone and the next one started (the screen crossed
        // a breakpoint while loading), so only the current run splits text once they are in.
        let current = true
        self.add(() => () => {
          current = false
        })

        // Split once the fonts are in, inside this context so it is undone with everything else.
        const lightStatement = self.add('lightStatement', () => {
          // The tokens are left whole: their own text ("200 OK") is not part of the sentence. No ARIA from the split:
          // a paragraph may not carry a label, and its words read as they are (the tokens are hidden from readers).
          const split = SplitText.create(statement, {
            type: 'words',
            wordsClass: 'will-change-[opacity]',
            ignore: '[data-token]',
            aria: 'none',
          })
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

            // The word's token grows and fades in with it (it stays once read), then its own parts play.
            const token = m.el.querySelector<HTMLElement>('[data-token]')
            if (!token) return
            tl.fromTo(token, { opacity: 0.16, scale: 0.8 }, { opacity: 1, scale: 1, ease: 'power2.out' }, m.at)
            const kind = token.dataset.token ?? ''
            const parts = token.querySelectorAll('[data-token-part]')
            if (PART_FROM[kind] && parts.length) {
              tl.fromTo(parts, PART_FROM[kind], { ...PART_TO[kind], ease: 'power2.out', duration: WORD_LIGHT * 0.8 }, m.at + WORD_LIGHT * 0.3)
            }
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
          if (current) lightStatement()
        })

        liveWhileVisible(statement)
        // The list, not [data-facts]: that also holds the photo, which on phones comes well before the rows.
        liveWhileVisible(root.querySelector('[data-facts] dl'))

        // With a mouse on the status pill its label rolls over. A line always leaves upward and the next
        // always arrives from below, so none crosses the label backward.
        const status = root.querySelector<HTMLElement>('[data-status]')
        const [rest, hover] = Array.from(status?.querySelectorAll<HTMLElement>('[data-roll]') ?? [])
        if (status && rest && hover) {
          gsap.set(hover, { y: 0, yPercent: 150 })
          let shown = rest
          const show = self.add('statusRoll', (line: HTMLElement) => {
            if (line === shown) return
            gsap.to(shown, { yPercent: -150, ...ROLL })
            gsap.fromTo(line, { yPercent: 150 }, { yPercent: 0, ...ROLL })
            shown = line
          })
          const enter = (e: PointerEvent) => e.pointerType === 'mouse' && show(hover)
          const leave = (e: PointerEvent) => e.pointerType === 'mouse' && show(rest)
          status.addEventListener('pointerenter', enter)
          status.addEventListener('pointerleave', leave)
          self.add(() => () => {
            status.removeEventListener('pointerenter', enter)
            status.removeEventListener('pointerleave', leave)
          })
        }

        // Facts: the rule draws across, then the term lights up and its line after it, so each line can be
        // read while its row is on screen.
        root.querySelectorAll<HTMLElement>('[data-fact]').forEach((row) => {
          gsap
            .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: row, start: 'top 94%', end: 'top 64%', scrub: true } })
            .fromTo(row, { '--rule': 0 }, { '--rule': 1, duration: 1 }, 0)
            .fromTo(row.querySelectorAll('dt, dd'), { opacity: 0.16 }, { opacity: 1, duration: 0.6, stagger: 0.2 }, 0.2)
        })

        /*
          The fact lines play as the 3D stack passes behind them. While the skills act rises by one screen
          (the same span HomeMotion feeds the stack as skillsIn), the stack moves in a straight line from its
          About pose to its Skills pose, so against the page it runs down and across through the facts. As
          that line reaches each word, the word hops, takes on the stack's violet at the top of the hop and
          lands in the ink (.fact-word), and it all plays back if the page goes back.
        */
        const sweep = self.add('sweep', () => {
          const skills = document.getElementById('skills')
          const lines = root.querySelectorAll<HTMLElement>('[data-fact] dd')
          if (!skills || !lines.length) return
          // Split into words only, so the lines read as they are: no ARIA from the split.
          const split = SplitText.create(lines, { type: 'words', wordsClass: 'fact-word', aria: 'none' })
          const words = split.words as HTMLElement[]
          const setRise = words.map((word) => gsap.quickSetter(word, 'yPercent') as (v: number) => void)
          let at = words.map(() => 0)
          // Where each word last was, so only the words the stack is passing are touched.
          const last = words.map(() => -1)

          const paint = (trip: number) =>
            words.forEach((word, i) => {
              const k = gsap.utils.clamp(0, 1, (trip - at[i]) / SWEEP_SOFT)
              if (k === last[i]) return
              last[i] = k
              const arc = Math.sin(Math.PI * k)
              setRise[i](-HOP * arc)
              word.style.setProperty('--flash', arc.toFixed(3))
              word.style.setProperty('--passed', k.toFixed(3))
            })

          // Where along the stack's trip each word sits: the stack's middle on the page as the act starts to
          // rise (scroll at start) and once it is up (scroll at end), and each word's middle projected onto
          // the line between.
          const measure = (start: number, end: number) => {
            const w = window.innerWidth
            const h = window.innerHeight
            const poses = stackPoses(false, 1)
            const ax = ((1 + poses.about.fx) / 2) * w
            const ay = start + ((1 - poses.about.fy) / 2) * h
            const dx = ((1 + poses.skills.fx) / 2) * w - ax
            const dy = end + ((1 - poses.skills.fy) / 2) * h - ay
            // Measured at rest, so every word is painted afresh after.
            gsap.set(words, { yPercent: 0 })
            last.fill(-1)
            at = words.map((word) => {
              const r = word.getBoundingClientRect()
              const t = ((r.left + r.width / 2 - ax) * dx + (r.top + window.scrollY + r.height / 2 - ay) * dy) / (dx * dx + dy * dy)
              // Nothing hops before the stack sets off, and everything has by the time it arrives.
              return gsap.utils.clamp(0, 1 - SWEEP_SOFT, t - SWEEP_LEAD)
            })
          }

          const trip = ScrollTrigger.create({
            trigger: skills,
            start: 'top bottom',
            end: 'top top',
            onUpdate: (st) => paint(st.progress),
            onRefresh: (st) => {
              measure(st.start, st.end)
              paint(st.progress)
            },
          })
          measure(trip.start, trip.end)
          paint(trip.progress)

          return () => {
            trip.kill()
            split.revert()
          }
        })
        document.fonts.ready.then(() => {
          if (wide && current) sweep()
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
        I build the whole stack.{' '}
        <span data-layer="Interface">
          <ScreenToken />
          Interfaces
        </span>{' '}
        people enjoy using,{' '}
        <span data-layer="Services">
          <ResponseToken />
          APIs
        </span>{' '}
        that hold up,{' '}
        <span data-layer="Data">
          <ChartToken />
          data
        </span>{' '}
        that stays clean, and{' '}
        <span data-layer="Intelligence">
          <TypingToken />
          AI
        </span>{' '}
        that does real work.
      </p>

      <div data-facts className="mt-20 750:mt-28">
        {/* The hero's own cut-out portrait, for the screens where the hero leaves it out (Portrait.tsx), so each
            screen shows one photo and it is the same one. No frame: the shoulders fade into the ground. */}
        <div data-in className="relative mb-14 aspect-[1093/1106] w-[min(19rem,72vw)] [mask-image:linear-gradient(#000_46%,rgba(0,0,0,0.55)_68%,rgba(0,0,0,0.18)_84%,transparent_97%)] 750:mb-20 [@media(min-width:1000px)_and_(min-aspect-ratio:9/10)]:hidden">
          <Image
            src="/images/dhanavel-portrait.webp"
            alt="Portrait of Dhanavel R"
            fill
            sizes="(min-width: 422px) 304px, 72vw"
            className="object-contain object-bottom"
          />
        </div>
        <dl>
          {FACTS.map((f) => (
            <div
              data-fact
              key={f.term}
              className="relative grid gap-3 py-7 before:absolute before:inset-x-0 before:top-0 before:h-px before:origin-left before:bg-line before:content-[''] before:[transform:scaleX(var(--rule,1))] 750:grid-cols-12 750:items-baseline 750:gap-x-10 750:py-9"
            >
              {/* The term and its art may run up to the detail's column, so CoverAI's badges stay on its line. */}
              <dt className="display-narrow flex flex-wrap items-center gap-x-5 gap-y-4 text-[clamp(1.9rem,3.6vw,3.25rem)] leading-none 750:col-span-7">
                <span>{f.term}</span>
                {f.art}
              </dt>
              <dd className="max-w-[40ch] text-ink-soft 750:col-span-5 750:col-start-8 750:text-lg">{f.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
