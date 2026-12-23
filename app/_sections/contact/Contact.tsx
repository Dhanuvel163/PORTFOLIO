'use client'
import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import Magnetic from '@/components/motion/Magnetic'
import EmailMenu, { EMAIL } from '@/components/site/EmailMenu'

/*
  Act 6, Resolution. Device: flow + magnet.
  The ground turns dark again and the stack comes back whole beside one clear action.
*/

const SOCIALS = [
  { label: 'GitHub', href: 'https://github.com/Dhanuvel163' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/dhanavel-ramachandran-721802193/' },
  { label: 'Medium', href: 'https://medium.com/@dhanuram99' },
  { label: 'Peerlist', href: 'https://peerlist.io/dhanuram99' },
  { label: 'X', href: 'https://x.com/dhanavel19' },
  { label: 'Instagram', href: 'https://www.instagram.com/dhanavel_____/' },
]

// The email it starts, open to any of the reasons the section names; the hero's button starts a project email.
const SUBJECT = 'Getting in touch via dhanavel.com'
const BODY = [
  'Hi Dhanavel,',
  '',
  'I came across your portfolio and wanted to get in touch.',
  '',
  "What it's about:",
  '',
  'Thanks,',
].join('\n')

export default function Contact() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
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
    },
    { scope: ref },
  )

  return (
    <section
      ref={ref}
      id="contact"
      aria-labelledby="contact-title"
      className="wrap relative z-10 flex min-h-[100svh] flex-col justify-end pb-[clamp(3rem,10vh,7rem)] pt-[55svh] 800:justify-center 800:pt-[var(--section)]"
    >
      <h2 data-in id="contact-title" className="display-narrow max-w-[12ch] text-[clamp(2.8rem,7.4vw,7.4rem)]">
        Have something to build?
      </h2>
      <p data-in className="mt-6 max-w-[38ch] text-lg text-ink-soft">
        Freelance work, a collaboration, or a question about something I built.
      </p>
      {/* Above the socials list, so the menu opening over it is too. */}
      <div data-in className="relative z-20 mt-10">
        <EmailMenu subject={SUBJECT} body={BODY} showAddress={false} className="w-fit">
          {(trigger) => (
            <Magnetic strength={0.22}>
              <a className="link-line display-narrow text-[clamp(1.4rem,3.4vw,3rem)] text-accent-ink" {...trigger}>
                {EMAIL}
              </a>
            </Magnetic>
          )}
        </EmailMenu>
      </div>
      <ul data-in className="mt-12 flex flex-wrap gap-x-7 gap-y-3 font-medium">
        {SOCIALS.map((s) => (
          <li key={s.label}>
            <a href={s.href} target="_blank" rel="noopener noreferrer" className="link-line">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
