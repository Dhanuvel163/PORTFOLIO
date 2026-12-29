'use client'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { CONTACT_BODY, CONTACT_SUBJECT } from '@/lib/contact'
import { stack } from '@/lib/stack'
import Magnetic from '@/components/motion/Magnetic'
import EmailMenu, { EMAIL } from './EmailMenu'
import Roll from './Roll'

/*
  Act 6, Resolution, and the head of the site's footer (Footer.tsx), so every page closes on the one action.
  Device: flow + magnet. On the home page the ground turns dark again and the stack comes back whole beside the
  action, then folds into a laptop whose screen shows the email that action starts (StackScene): there the act is a
  screen tall, and on a phone the laptop has the top of it. Elsewhere there is no stack, and the act is only as
  tall as what is in it. The question ends in the logo's caret, waiting for the reply. That one action is the act's
  button, "Email me": a violet pill like the laptop's send button, ending in its arrow, which opens the ways to
  write (EmailMenu). Its label rolls over under a mouse, and the laptop's send key lights while it is pointed at
  or focused. Beside it the address itself, which copies with a click. The networks are in the footer's links,
  under it.
*/

export function Arrow({ className = '' }: { className?: string }) {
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

const COPY = 'M6 6h7v7H6zM10 6V3H3v7h3'
const CHECK = 'M3.5 8.5l3 3L12.5 5'

// The address, in words, for whoever would rather copy it: a click copies it and says so for a moment.
function CopyAddress() {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 1800)
    return () => window.clearTimeout(t)
  }, [copied])
  const copy = () => {
    navigator.clipboard?.writeText(EMAIL).then(
      () => setCopied(true),
      () => {},
    )
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${EMAIL}`}
      className="group inline-flex min-h-12 items-center gap-2.5 text-ink-soft transition-colors duration-150 hover:text-ink focus-visible:text-ink"
    >
      <span className="link-line">{EMAIL}</span>
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={`h-4 w-4 shrink-0 ${copied ? 'text-accent-ink' : ''}`}
      >
        <path d={copied ? CHECK : COPY} />
      </svg>
      <span aria-live="polite" className={`text-sm ${copied ? 'text-accent-ink' : 'sr-only'}`}>
        {copied ? 'Copied' : ''}
      </span>
    </button>
  )
}

export default function Contact({ home }: { home: boolean }) {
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
          // Clamped: off the home page the act is short, and at the very end of a short page its top may never
          // get that far up the screen.
          scrollTrigger: { trigger: root, start: 'clamp(top 45%)', once: true },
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
      className={`wrap relative ${
        home
          ? 'flex min-h-[100svh] flex-col justify-end pb-[clamp(3rem,10vh,7rem)] pt-[55svh] 800:justify-center 800:pb-[clamp(2.5rem,7vh,7rem)] 800:pt-[var(--section)]'
          : 'pb-[clamp(3rem,10vh,6rem)]'
      }`}
    >
      <h2 data-in id="contact-title" className="display-narrow max-w-[12ch] text-[clamp(2.8rem,7.4vw,7.4rem)]">
        Have something to build?
        <span className="contact-caret" aria-hidden="true" />
      </h2>
      <p data-in className="mt-6 max-w-[38ch] text-lg text-ink-soft">
        Freelance work, a collaboration, or a question about something I built.
      </p>
      {/* Above the footer's links, so the menu opening over them is too. */}
      <div data-in className="relative z-20 mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 800:mt-10">
        <EmailMenu subject={CONTACT_SUBJECT} body={CONTACT_BODY} showAddress={false} className="w-fit">
          {(trigger) => (
            <Magnetic strength={0.22}>
              <a className="contact-email" {...trigger}>
                <Roll text="Email me" />
                <span className="contact-email-go" aria-hidden="true">
                  <Arrow />
                </span>
              </a>
            </Magnetic>
          )}
        </EmailMenu>
        <CopyAddress />
      </div>
      {/* Off the home page there is no stack to fold into the laptop, so a still of that same laptop fills the right
          half instead. Decoration only: the heading and the email already say everything it shows. */}
      {!home && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-[var(--gutter,1.5rem)] hidden items-center 1000:flex"
        >
          <div data-in className="w-[min(36vw,34rem)]">
            <Image src="/images/contact-laptop.webp" alt="" width={1196} height={953} sizes="36vw" className="contact-laptop h-auto w-full" />
          </div>
        </div>
      )}
    </section>
  )
}
