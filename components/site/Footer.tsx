'use client'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { gsap, SplitText, useGSAP } from '@/lib/gsap'
import { keepKerningByWord } from '@/lib/kerning'
import { scrollToTarget } from '@/lib/lenis'
import { PAST } from '@/lib/roll'
import Contact, { Arrow } from './Contact'
import { footerPlay } from './footerPlay'
import Roll from './Roll'
import github from './logos/github.svg'
import linkedin from './logos/linkedin.svg'
import medium from './logos/medium.svg'
import peerlist from './logos/peerlist.svg'
import x from './logos/x.svg'
import instagram from './logos/instagram.svg'

/*
  The site's footer: one close for every page, so it reads as ended, with some fun on the way out. It opens on the
  Contact act and its one action (Contact.tsx); on the home page the laptop beside it leaves with it as the rest
  comes up (HomeMotion). Then the way around: the home page's acts to jump back to, and the archive; the
  networks; and a sign-off that knows how far the visitor scrolled, with a way back up that plays the opening again. Under a mouse each link rolls its letters over through soft edges, as the email does.
  Last the name across the full width, ending in its violet full stop: the page opens on the name and closes on it.
  The name rises letter by letter through its line's soft edges (.soft-clip) once it is well on screen, as the
  CoverAI name does. Risen, it is a toy (footerPlay.ts): the letters hop under the pointer, and the full stop is
  loose, free to fly anywhere under the Contact act.
  Reduced motion: the name is simply there, and still, and nothing rolls.
*/

// The home page's acts after the opening, in order; "From the top" is the way to the opening.
const JUMPS = [
  { label: 'About', id: 'about' },
  { label: 'Skills', id: 'skills' },
  { label: 'Work', id: 'work' },
  { label: 'Products', id: 'product' },
]

// Each network's own logo, in its version for a dark ground where it has one, since the footer is on --night.
// From svgl.app, and Medium from Simple Icons, in white as its brand colour is black. The logos are their owners'
// trademarks.
const SOCIALS = [
  { label: 'GitHub', href: 'https://github.com/Dhanuvel163', logo: github },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/dhanavel-ramachandran-721802193/', logo: linkedin },
  { label: 'Medium', href: 'https://medium.com/@dhanuram99', logo: medium },
  { label: 'Peerlist', href: 'https://peerlist.io/dhanuram99', logo: peerlist },
  { label: 'X', href: 'https://x.com/dhanavel19', logo: x },
  { label: 'Instagram', href: 'https://www.instagram.com/dhanavel_____/', logo: instagram },
]

const pad = (n: number) => String(n).padStart(2, '0')
// A CSS pixel is a 96th of an inch.
const toMetres = (px: number) => (px / 96) * 0.0254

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

function ArrowRight() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="inline-block"
    >
      <path d="M3.5 8h9M8.5 4l4 4-4 4" />
    </svg>
  )
}

// How far the page has been scrolled since it opened, in metres. A jump of more than a screen or two is the page
// being put somewhere (a reload landing where it was), not scrolling. Its own component, so that only this line
// draws again as the count goes up, not the whole footer.
function Thanks() {
  const [metres, setMetres] = useState(0)
  useEffect(() => {
    let last = window.scrollY
    let total = 0
    const onScroll = () => {
      const y = window.scrollY
      const step = Math.abs(y - last)
      last = y
      if (step < 2 * window.innerHeight) total += step
      setMetres(Math.floor(toMetres(total) * 10) / 10)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <p className="mt-2 text-ink-soft">
      {metres >= 1 ? `Thanks for scrolling all ${metres.toFixed(1)} metres.` : 'Thanks for scrolling all the way down.'}
    </p>
  )
}

export default function Footer({ projectCount, builtYear }: { projectCount: number; builtYear: number }) {
  // Pages are prerendered, so the first render must use the build's year to match the HTML; then the visitor's own.
  const [year, setYear] = useState(builtYear)
  useEffect(() => setYear(new Date().getFullYear()), [])
  const ref = useRef<HTMLElement>(null)
  const pathname = usePathname()
  const home = pathname === '/'
  const archive = pathname === '/projects'
  const [hint, setHint] = useState('')

  useGSAP(
    () => {
      const name = ref.current?.querySelector<HTMLElement>('[data-name]')
      if (!name) return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The split loses the kerning between the letters, which goes back a word at a time once the display
        // face is in.
        // The name is hidden from screen readers already, and a paragraph may not carry the label the split would add.
        const split = SplitText.create(name, { type: 'chars', aria: 'none' })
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

  // On the home page, to the act on the page's own glide, as the header's links go; from another page, to the
  // act on the home page.
  const jump = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (!home) return
    e.preventDefault()
    scrollToTarget(`#${id}`)
    history.replaceState(null, '', `#${id}`)
  }

  // On the archive's own page its link is where the visitor is, and takes them back up it.
  const toArchiveTop = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!archive) return
    e.preventDefault()
    scrollToTarget(0)
  }

  // Back up the page on the page's own glide, and once there the name plays its entrance again (Hero.tsx). Focus
  // goes to the header's home link, which brings the header back.
  const toTop = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    scrollToTarget(0, () => window.dispatchEvent(new Event('hero:replay')))
    history.replaceState(null, '', location.pathname)
    document.querySelector<HTMLElement>('.site-header a')?.focus({ preventScroll: true })
  }

  return (
    <footer ref={ref} id="site-footer" className="relative z-10">
      <Contact home={home} />

      {/* The rest, where the loose full stop flies (data-play): overflow-clip keeps it in, and keeps the room the
          name's soft lower edge reaches into from lengthening the page. */}
      <div id="footer-end" data-play className="wrap relative overflow-clip pb-[clamp(1.25rem,3vh,2rem)]">
        <div className="grid gap-x-8 gap-y-12 border-t border-line pt-[clamp(2rem,5vh,3.5rem)] 750:grid-cols-12">
          <nav aria-labelledby="footer-jump" className="750:col-span-7 1000:col-span-5">
            <p id="footer-jump" className="text-sm text-ink-soft">
              Jump to
            </p>
            <ul className="mt-2">
              {JUMPS.map((item, i) => (
                <li key={item.id}>
                  <a
                    href={home ? `#${item.id}` : `/#${item.id}`}
                    onClick={(e) => jump(e, item.id)}
                    className="foot-link foot-jump"
                  >
                    <span aria-hidden="true" className="foot-jump-num">
                      {pad(i + 1)}
                    </span>
                    <span className="display-narrow text-[clamp(1.5rem,2.3vw,2.1rem)]">
                      <Roll text={item.label} />
                    </span>
                  </a>
                </li>
              ))}
              <li>
                <Link
                  href="/projects"
                  onClick={toArchiveTop}
                  aria-current={archive ? 'page' : undefined}
                  className="foot-link foot-jump"
                >
                  <span aria-hidden="true" className="foot-jump-num">
                    {pad(JUMPS.length + 1)}
                  </span>
                  <span className="display-narrow text-[clamp(1.5rem,2.3vw,2.1rem)]">
                    <Roll text={`All ${projectCount} projects`} />
                  </span>
                  <span aria-hidden="true" className="foot-jump-note">
                    {archive ? 'You’re here' : <ArrowRight />}
                  </span>
                </Link>
              </li>
            </ul>
          </nav>

          <div className="750:col-span-5 1000:col-span-3 1000:col-start-7">
            <p id="footer-elsewhere" className="text-sm text-ink-soft">
              Elsewhere
            </p>
            <ul aria-labelledby="footer-elsewhere" className="mt-2 grid grid-cols-2 gap-x-6 750:grid-cols-1">
              {SOCIALS.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="foot-link foot-social">
                    {/* The network's logo leads; under a mouse it hops and tips as the tools' logos do. */}
                    <span aria-hidden="true" className="foot-social-logo">
                      <Image src={s.logo} alt="" height={18} className="h-[1.125rem] w-auto" />
                    </span>
                    <Roll text={s.label} />
                    <span className="sr-only"> (opens in a new tab)</span>
                    {/* The arrow, drawn twice: under a mouse it leaves the way it points and its copy follows in. */}
                    <span aria-hidden="true" className="foot-social-mark">
                      <Arrow />
                      <Arrow />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="750:col-span-12 750:flex 750:items-end 750:justify-between 750:gap-8 1000:col-span-3 1000:col-start-10 1000:block 1000:text-right">
            <div>
              <p className="display-narrow text-[clamp(1.5rem,2.3vw,2.1rem)]">That’s a wrap.</p>
              <Thanks />
            </div>
            <a
              href="#top"
              onClick={toTop}
              className="btn btn-ghost btn-arrow group relative mt-6 shrink-0 750:mt-0 1000:mt-7"
            >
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
        </div>

        {/* The display face sets the name 6.99em wide, so 14.2cqi fills the width with a hair to spare. Hidden from
            assistive tech, which has the name in the hero's heading and the line below. */}
        <div className="mt-[clamp(2.5rem,8vh,5rem)] [container-type:inline-size]">
          <p data-name aria-hidden="true" className="display soft-clip select-none whitespace-nowrap text-[14.2cqi]">
            Dhanavel R<span className="text-violet">.</span>
          </p>
        </div>
        <div className="mt-5 flex flex-col gap-1 text-sm text-ink-soft 750:flex-row 750:justify-between">
          <p>© {year} Dhanavel R</p>
          {/* What the toy says: a hint, then the kicks in a row. Its line is kept, so a new one never moves the page. */}
          <p aria-hidden="true" className={`min-h-5 transition-opacity duration-700 ${hint ? 'opacity-100' : 'opacity-0'}`}>
            {hint}
          </p>
        </div>
      </div>
    </footer>
  )
}
