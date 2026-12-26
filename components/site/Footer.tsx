'use client'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { gsap, SplitText, useGSAP } from '@/lib/gsap'
import { keepKerningByWord } from '@/lib/kerning'
import { scrollToTarget } from '@/lib/lenis'
import { PAST } from '@/lib/roll'
import { footerPlay } from './footerPlay'

/*
  The page's end, so it reads as one, with some fun on the way out. A sign-off that knows how far the visitor
  scrolled, a way back up that plays the opening again, then the name across the full width, ending in its violet
  full stop: the page opens on the name and closes on it. The name rises letter by letter through its line's soft
  edges (.soft-clip) once it is well on screen, as the CoverAI name does. Risen, it is a toy (footerPlay.ts): the
  letters hop under the pointer, and the full stop is loose. On the home page the laptop leaves with the Contact act
  as this comes up (HomeMotion), so it never hangs over it.
  Reduced motion: the name is simply there, and still.
*/

function ArrowUp({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M8 12.5v-9M4 7.5l4-4 4 4" />
    </svg>
  )
}

// How far the page has been scrolled since it opened, in metres: a CSS pixel is a 96th of an inch. A jump of more
// than a screen or two is the page being put somewhere (a reload landing where it was), not scrolling.
function useScrolledMetres() {
  const [metres, setMetres] = useState(0)
  useEffect(() => {
    let last = window.scrollY
    let total = 0
    const onScroll = () => {
      const y = window.scrollY
      const step = Math.abs(y - last)
      last = y
      if (step < 2 * window.innerHeight) total += step
      setMetres(Math.floor((total / 96) * 0.254) / 10)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return metres
}

export default function Footer() {
  const ref = useRef<HTMLElement>(null)
  const metres = useScrolledMetres()
  const [hint, setHint] = useState('')

  useGSAP(
    () => {
      const name = ref.current?.querySelector<HTMLElement>('[data-name]')
      if (!name) return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The split loses the kerning between the letters, which goes back a word at a time once the display
        // face is in.
        const split = SplitText.create(name, { type: 'chars' })
        const chars = split.chars as HTMLElement[]
        let live = true
        let stop: (() => void) | undefined
        document.fonts.ready.then(() => {
          if (live) keepKerningByWord(name, chars)
        })
        gsap.from(chars, {
          yPercent: PAST,
          duration: 1.1,
          ease: 'expo.out',
          stagger: 0.05,
          // Clamped: on a phone the name can stand lower than that even at the very end of the page, and it
          // must still come in when the page gets there.
          scrollTrigger: { trigger: name, start: 'clamp(top 85%)', once: true },
          // Risen, the line's soft edges have done their work. Without them the letters can leave the line (the
          // letters rest well inside the edges, so nothing shows the change), and the name becomes a toy.
          onComplete: () => {
            document.fonts.ready.then(() => {
              if (!live) return
              name.classList.remove('soft-clip')
              stop = footerPlay(name, chars, setHint)
            })
          },
        })
        return () => {
          live = false
          stop?.()
          name.classList.add('soft-clip')
          split.revert()
          setHint('')
        }
      })
    },
    { scope: ref },
  )

  // Back up the page on the page's own glide, and once there the name plays its entrance again (Hero.tsx). Focus
  // goes to the header's home link, which brings the header back.
  const toTop = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    scrollToTarget(0, () => window.dispatchEvent(new Event('hero:replay')))
    history.replaceState(null, '', location.pathname)
    document.querySelector<HTMLElement>('.site-header a')?.focus({ preventScroll: true })
  }

  return (
    // The name is sized to the footer's own width (cqi), so it fills it at any size; overflow-clip keeps the room
    // its soft lower edge reaches into from lengthening the page, and the loose full stop inside the footer.
    <footer
      ref={ref}
      id="site-footer"
      className="wrap relative z-10 overflow-clip border-t border-line pb-[clamp(1.25rem,3vh,2rem)] pt-[clamp(3rem,9vh,6rem)] [container-type:inline-size]"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-7">
        <div>
          <p className="display-narrow text-[clamp(1.9rem,3.6vw,3.25rem)]">That’s a wrap.</p>
          <p className="mt-3 text-lg text-ink-soft">
            {metres >= 1
              ? `Thanks for scrolling all ${metres.toFixed(1)} metres.`
              : 'Thanks for scrolling all the way down.'}
          </p>
        </div>
        <a href="#top" onClick={toTop} className="btn btn-ghost btn-arrow group relative">
          From the top
          <span className="btn-arrow-dot bg-ink text-canvas">
            <ArrowUp />
          </span>
          {/* The hover fill: the same button in the other colours, opened from the arrow's circle (as on Work). */}
          <span aria-hidden="true" className="btn-fill">
            From the top
            <span className="btn-arrow-dot bg-violet text-white">
              <ArrowUp className="transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-focus-visible:-translate-y-0.5" />
            </span>
          </span>
        </a>
      </div>
      {/* The display face sets the name 6.99em wide, so 14.2cqi fills the footer with a hair to spare. Hidden from
          assistive tech, which has the name in the hero's heading and the line below. */}
      <div className="mt-[clamp(2.5rem,8vh,5rem)]">
        <p data-name aria-hidden="true" className="display soft-clip select-none whitespace-nowrap text-[14.2cqi]">
          Dhanavel R<span className="text-violet">.</span>
        </p>
      </div>
      <div className="mt-5 flex flex-col gap-1 text-sm text-ink-soft 750:flex-row 750:justify-between">
        <p>© {new Date().getFullYear()} Dhanavel R</p>
        {/* What the toy says: a hint, then the kicks in a row. Its line is kept, so a new one never moves the page. */}
        <p aria-hidden="true" className={`min-h-5 transition-opacity duration-700 ${hint ? 'opacity-100' : 'opacity-0'}`}>
          {hint}
        </p>
      </div>
    </footer>
  )
}
