'use client'
import LogoMark from './LogoMark'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { scrollToTarget } from '@/lib/lenis'
import { LANDED } from '@/lib/place'

// Work and Skills are on the home page; Contact heads the footer, so every page has it.
const NAV = [
  { label: 'Work', id: 'work', everywhere: false },
  { label: 'Skills', id: 'skills', everywhere: false },
  { label: 'Contact', id: 'contact', everywhere: true },
]

// From the top of the page the header leaves with it: it slides up and fades in step with the scroll and is
// gone this far down, before the hero's portrait can reach the logo. Back up the page it glides in again,
// clear over the hero it was set with, and further down with its scrim (globals.css).
const TOP_BAND = 160
// Far enough up to take the scrim's tail, which runs past the header's foot, off the screen too.
const AWAY = -135

export default function Header() {
  const pathname = usePathname()
  const onHome = pathname === '/'
  const ref = useRef<HTMLElement>(null)

  // Leave on the way down, return on the way up. Transform and opacity only. Past the top band the scrim
  // comes back with it, so what scrolls under the header never runs into the logo or the links.
  useGSAP(() => {
    const el = ref.current
    if (!el) return
    // Each eases toward where the scroll puts it, so the header keeps close to the page and never jumps.
    const toY = gsap.quickTo(el, 'yPercent', { duration: 0.5, ease: 'power3.out' })
    const toOpacity = gsap.quickTo(el, 'opacity', { duration: 0.5, ease: 'power3.out' })
    // 0 is on show, 1 is gone. Only a change is passed on.
    let away = 0
    const place = (next: number) => {
      if (next === away) return
      away = next
      toY(AWAY * next)
      toOpacity(1 - next)
    }
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const y = self.scroll()
        const down = self.direction === 1
        // Clamped, so a phone's bounce at the very top leaves the header be.
        place(down ? gsap.utils.clamp(0, 1, y / TOP_BAND) : 0)
        // The scrim arrives with the header when it comes back part way down the page. On the way down the
        // header has already gone by the end of the top band, and in the band it is clear.
        if (y <= TOP_BAND) el.removeAttribute('data-scrim')
        else if (!down) el.setAttribute('data-scrim', '')
      },
      // On load the header shows wherever the page lands (a link to a section, a reload).
      onRefresh: (self) => el.toggleAttribute('data-scrim', self.scroll() > TOP_BAND),
    })
    // A keyboard reaching the logo or the links brings the header back wherever the page is. So does the home
    // page being put in place on load (lib/place.ts): the jump there is not the visitor scrolling down.
    const back = () => {
      place(0)
      el.toggleAttribute('data-scrim', st.scroll() > TOP_BAND)
    }
    el.addEventListener('focusin', back)
    window.addEventListener(LANDED, back)
    return () => {
      el.removeEventListener('focusin', back)
      window.removeEventListener(LANDED, back)
    }
  }, [pathname])

  // A section on this page is glided to; one on the home page from another page is a link there.
  const onAnchor = (e: React.MouseEvent<HTMLAnchorElement>, item: (typeof NAV)[number]) => {
    if (!onHome && !item.everywhere) return
    e.preventDefault()
    scrollToTarget(`#${item.id}`)
    history.replaceState(null, '', `#${item.id}`)
  }

  return (
    <header ref={ref} className="site-header wrap fixed inset-x-0 top-0 z-50 flex items-center justify-between py-4 text-ink 750:py-6">
      {/* Same height as the old badge, so the header keeps its size. */}
      <Link
        href="/"
        aria-label="Dhanavel R, home"
        className="group flex h-11 items-center transition-transform duration-150 ease-out active:scale-[0.97] 750:h-[3.25rem]"
      >
        <LogoMark className="text-[1.9rem] 750:text-[2.3rem]" />
      </Link>
      <nav aria-label="Primary">
        <ul className="flex items-center gap-5 text-sm font-medium 500:gap-8 500:text-[0.95rem]">
          {NAV.map((item) => (
            <li key={item.id}>
              <a
                href={onHome || item.everywhere ? `#${item.id}` : `/#${item.id}`}
                onClick={(e) => onAnchor(e, item)}
                className="link-line"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
