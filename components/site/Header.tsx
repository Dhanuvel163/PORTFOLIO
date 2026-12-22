'use client'
import LogoMark from './LogoMark'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { scrollToTarget } from '@/lib/lenis'

const NAV = [
  { label: 'Work', id: 'work' },
  { label: 'Skills', id: 'skills' },
  { label: 'Contact', id: 'contact' },
]

export default function Header() {
  const pathname = usePathname()
  const onHome = pathname === '/'
  const ref = useRef<HTMLElement>(null)

  // Hide on the way down, return on the way up. Transform only.
  useGSAP(() => {
    const el = ref.current
    if (!el) return
    const show = gsap.quickTo(el, 'yPercent', { duration: 0.35, ease: 'power3.out' })
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => show(self.direction === 1 && self.scroll() > 160 ? -110 : 0),
    })
  }, [pathname])

  const onAnchor = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    if (!onHome) return
    e.preventDefault()
    scrollToTarget(`#${id}`)
    history.replaceState(null, '', `#${id}`)
  }

  return (
    <header ref={ref} className="wrap fixed inset-x-0 top-0 z-50 flex items-center justify-between py-4 text-ink 750:py-6">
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
              <a href={onHome ? `#${item.id}` : `/#${item.id}`} onClick={(e) => onAnchor(e, item.id)} className="link-line">
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
