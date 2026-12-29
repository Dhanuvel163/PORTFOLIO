'use client'
import { useRef } from 'react'
import { gsap, SplitText, useGSAP } from '@/lib/gsap'
import { keepKerningByWord } from '@/lib/kerning'
import { scrollToTarget } from '@/lib/lenis'
import Portrait from './Portrait'
import StartProject from './StartProject'
import XRayLens from './XRayLens'

/*
  Act 1, Recognition. Device: kinetic.
  The name writes itself in behind the logo's violet cursor while the stack turns beside it,
  and the portrait above it rises from behind the name.
  Four text elements: name, one line, two actions.
*/

// The cursor's run along the name: longer on a wide screen, where it has further to go.
const glideFor = (run: number) => 0.6 + 0.35 * Math.min(1, run / 1200)
const GLIDE_EASE = 'power2.inOut'

// The display face's full stop, measured: its ink is 0.218em wide and 0.183em tall, standing on the baseline
// 0.066em into a letter box 0.3145em wide and 0.94em tall, with the baseline 0.804em down. Scaled from that corner
// it becomes the logo's cursor, 0.46em by 0.13em on the same baseline (.logo-caret in globals.css).
const CARET = { scaleX: 0.46 / 0.218, scaleY: 0.13 / 0.183, transformOrigin: '21% 85.5%' }

// Far enough down that a letter starts wholly under its line's soft lower edge (.split-line in globals.css).
const BELOW = 120

/*
  How the name comes in. The logo's violet cursor, "_", rises at the start of the line and glides along it; each
  letter comes up out of the line, leaning into the cursor's way, as the cursor reaches it; and as the cursor comes
  to rest after the R it closes up into the name's full stop. The letters come in through a soft edge, not a cut.
  Transforms only. Returns the timeline, which SplitText keeps in step when it splits the name again (a resize).
  Once it has played the split goes: the name rests as plain text, set exactly as it is without the reveal.
*/
function write(split: SplitText) {
  const title = split.elements[0] as HTMLElement
  const chars = split.chars as HTMLElement[]
  // Played out, the letters stand where the whole name sets them, so the name goes back to plain text (a tick
  // later, outside the timeline's own update). That also ends SplitText's watch for a resize.
  const done = () => void gsap.delayedCall(0, () => split.revert())
  // A split word sets a little looser than the word whole, so the kerning goes back, a word at a time:
  // "Dhanavel", then "R." (SplitText makes the full stop, in a span of its own, a word apart from the R).
  keepKerningByWord(title, chars)
  const dot = chars[chars.length - 1]
  const letters = chars.slice(0, -1)
  const start = chars[0].getBoundingClientRect().left
  const run = dot.getBoundingClientRect().left - start
  if (!letters.length || run <= 0) {
    return gsap.from(chars, { yPercent: BELOW, duration: 1.25, ease: 'expo.out', onComplete: done })
  }
  // How far along the run the cursor reaches each letter, measured before anything moves.
  const over = letters.map((char) => Math.min(1, Math.max(0, (char.getBoundingClientRect().left - start) / run)))
  const glide = glideFor(run)
  const ease = gsap.parseEase(GLIDE_EASE)
  // When the cursor gets that far: the ease has no inverse, so it is found by halving.
  const when = (share: number) => {
    let lo = 0
    let hi = 1
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2
      if (ease(mid) < share) lo = mid
      else hi = mid
    }
    return hi * glide
  }
  const set = 0.1 // the cursor sets off as it comes up
  const tl = gsap.timeline({ delay: 0.1, onComplete: done })
  tl.fromTo(dot, { x: -run, yPercent: BELOW, ...CARET }, { yPercent: 0, duration: 0.45, ease: 'expo.out' }, 0)
  tl.to(dot, { x: 0, duration: glide, ease: GLIDE_EASE }, set)
  // Slowing into place, the cursor closes up into the full stop, with a touch of give as it lands.
  tl.to(dot, { scaleX: 1, scaleY: 1, duration: 0.45, ease: 'back.out(1.7)' }, set + glide - 0.2)
  letters.forEach((char, i) => {
    tl.fromTo(
      char,
      { yPercent: BELOW, rotate: 7, transformOrigin: '0% 100%' },
      { yPercent: 0, rotate: 0, duration: 0.9, ease: 'power3.out' },
      set + when(over[i]),
    )
  })
  return tl
}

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
        const splitName = (onSplit: (self: SplitText) => gsap.core.Animation) =>
          SplitText.create(title as HTMLElement, {
            type: 'lines, words, chars',
            mask: 'lines',
            linesClass: 'split-line',
            autoSplit: true,
            onSplit,
          })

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
          // Split after fonts load, so the letters fall where the real face puts them.
          split = splitName((self) => write(self))
          // Once the intro text has painted, the 3D stack may start loading (StackLayer waits for this).
          const shown = () => requestAnimationFrame(() => requestAnimationFrame(() => window.dispatchEvent(new Event('hero:shown'))))
          gsap.to(rest, { autoAlpha: 1, y: 0, duration: 0.62, ease: 'power3.out', stagger: 0.06, delay: 0.55, onStart: shown })
        })

        // Leaving the hero, the portrait sinks back behind the name.
        if (sink) {
          gsap.to(sink, {
            yPercent: 40,
            ease: 'none',
            scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: true },
          })
        }

        /*
          "From the top" in the footer brings the page back here, and the name plays its entrance again: first
          backwards and quickly, the cursor running back along the name and taking it down, then as it first came
          in. Not while it is still coming in.
        */
        const replay = () => {
          if (!split || split.isSplit) return
          let rewound = false
          split = splitName((self) => {
            const entrance = write(self)
            if (!rewound) {
              rewound = true
              entrance.progress(1, true).timeScale(2).reverse()
              entrance.eventCallback('onReverseComplete', () => void entrance.timeScale(1).play())
            }
            return entrance
          })
        }
        window.addEventListener('hero:replay', replay)

        return () => {
          window.removeEventListener('hero:replay', replay)
          split?.revert()
        }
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
          <StartProject />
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

      <XRayLens />
    </section>
  )
}
