'use client'
import { useRef, type CSSProperties } from 'react'
import Image from 'next/image'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { CONTACT_BODY, CONTACT_SUBJECT } from '@/lib/contact'
import { stack } from '@/lib/stack'
import Magnetic from '@/components/motion/Magnetic'
import EmailMenu, { EMAIL } from '@/components/site/EmailMenu'
import github from './logos/github.svg'
import linkedin from './logos/linkedin.svg'
import medium from './logos/medium.svg'
import peerlist from './logos/peerlist.svg'
import x from './logos/x.svg'
import instagram from './logos/instagram.svg'

/*
  Act 6, Resolution. Device: flow + magnet.
  The ground turns dark again and the stack comes back whole beside one clear action, then folds into a laptop
  whose screen shows the email that action starts (StackScene). The question ends in the logo's caret, waiting
  for the reply. The email, that one action, is the act's button: a violet pill like the laptop's send button,
  ending in its arrow. It rolls its letters over under a mouse, and the laptop's send key lights while it is
  pointed at or focused; the networks are chips under it.
*/

function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />
    </svg>
  )
}

// Each network's own logo, in its version for a dark ground where it has one, since this act closes on --night.
// From svgl.app, and Medium from Simple Icons, in white as its brand colour is black. The logos are their owners' trademarks.
const SOCIALS = [
  { label: 'GitHub', href: 'https://github.com/Dhanuvel163', logo: github },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/dhanavel-ramachandran-721802193/', logo: linkedin },
  { label: 'Medium', href: 'https://medium.com/@dhanuram99', logo: medium },
  { label: 'Peerlist', href: 'https://peerlist.io/dhanuram99', logo: peerlist },
  { label: 'X', href: 'https://x.com/dhanavel19', logo: x },
  { label: 'Instagram', href: 'https://www.instagram.com/dhanavel_____/', logo: instagram },
]

export default function Contact() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      // The caret's blinks run only while the heading is on screen (globals.css).
      ScrollTrigger.create({
        trigger: root.querySelector('h2'),
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => root.toggleAttribute('data-live', self.isActive),
      })
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(root.querySelectorAll('[data-in]'), {
          autoAlpha: 0,
          y: 14,
          duration: 0.62,
          ease: 'power3.out',
          stagger: 0.07,
          scrollTrigger: { trigger: root, start: 'top 45%', once: true },
        })
      })
      // The laptop's send key lights while the email is pointed at or has focus.
      const email = root.querySelector('.contact-email')
      const on = () => (stack.mailHover = true)
      const off = () => (stack.mailHover = false)
      const events = [['pointerenter', on], ['pointerleave', off], ['focus', on], ['blur', off]] as const
      events.forEach(([type, fn]) => email?.addEventListener(type, fn))
      return () => {
        events.forEach(([type, fn]) => email?.removeEventListener(type, fn))
        off()
      }
    },
    { scope: ref },
  )

  return (
    <section
      ref={ref}
      id="contact"
      aria-labelledby="contact-title"
      className="wrap relative z-10 flex min-h-[100svh] flex-col justify-end pb-[clamp(3rem,10vh,7rem)] pt-[55svh] 800:justify-center 800:pb-[clamp(2.5rem,7vh,7rem)] 800:pt-[var(--section)]"
    >
      <h2 data-in id="contact-title" className="display-narrow max-w-[12ch] text-[clamp(2.8rem,7.4vw,7.4rem)]">
        Have something to build?
        <span className="contact-caret" aria-hidden="true" />
      </h2>
      <p data-in className="mt-6 max-w-[38ch] text-lg text-ink-soft">
        Freelance work, a collaboration, or a question about something I built.
      </p>
      {/* Above the socials list, so the menu opening over it is too. The button is taller than the address was on
          its own, so the room around it is less, and the act keeps its height. */}
      <div data-in className="relative z-20 mt-7 800:mt-9">
        <EmailMenu subject={CONTACT_SUBJECT} body={CONTACT_BODY} showAddress={false} className="w-fit">
          {(trigger) => (
            <Magnetic strength={0.22}>
              {/* Named by its address: the letters below are drawn twice, for the roll. */}
              <a
                aria-label={EMAIL}
                className="contact-email display-narrow text-[clamp(1.15rem,2.2vw,2rem)]"
                {...trigger}
              >
                <span aria-hidden="true">
                  {Array.from(EMAIL, (letter, i) => (
                    <span key={i} className="roll-letter" style={{ '--i': i } as CSSProperties}>
                      <span>{letter}</span>
                      <span>{letter}</span>
                    </span>
                  ))}
                </span>
                <span className="contact-email-go" aria-hidden="true">
                  <Arrow />
                </span>
              </a>
            </Magnetic>
          )}
        </EmailMenu>
      </div>
      <ul data-in className="social-row mt-5 flex flex-wrap gap-2 800:mt-7">
        {SOCIALS.map((s) => (
          <li key={s.label}>
            <a href={s.href} target="_blank" rel="noopener noreferrer" className="social-chip">
              <Image src={s.logo} alt="" height={16} className="h-4 w-auto" />
              {s.label}
              <span className="sr-only"> (opens in a new tab)</span>
              <Arrow className="social-chip-go" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
