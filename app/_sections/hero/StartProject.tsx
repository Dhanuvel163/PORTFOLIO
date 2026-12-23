'use client'
import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import Magnetic from '@/components/motion/Magnetic'
import EmailMenu from '@/components/site/EmailMenu'

const ROLL = { duration: 0.45, ease: 'power3.out', overwrite: true }

// The email it starts: every subject from the site ends "via dhanavel.com", so one search finds them all.
const SUBJECT = 'Project inquiry via dhanavel.com'
const BODY = [
  'Hi Dhanavel,',
  '',
  "I'd like to talk to you about a project.",
  '',
  'What it is:',
  'Timeline:',
  '',
  'Thanks,',
].join('\n')

/*
  The hero's main action. With a mouse over it, its label rolls over; a click opens the ways to write to me.
  Only the button is magnetic: the menu stays where it opened while the pointer moves over it.
*/
export default function StartProject() {
  const ref = useRef<HTMLAnchorElement>(null)

  useGSAP(
    (_, contextSafe) => {
      const link = ref.current
      if (!link || !contextSafe || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const [rest, hover] = Array.from(link.querySelectorAll<HTMLElement>('[data-roll]'))
      // The CSS start position is replaced by GSAP's own, so the two never add up.
      gsap.set(hover, { y: 0, yPercent: 150 })
      let shown = rest

      // A line always leaves upward and the next always arrives from below, so none crosses the label backward.
      const show = contextSafe((line: HTMLElement) => {
        if (line === shown) return
        gsap.to(shown, { yPercent: -150, ...ROLL })
        gsap.fromTo(line, { yPercent: 150 }, { yPercent: 0, ...ROLL })
        shown = line
      })
      const enter = (e: PointerEvent) => e.pointerType === 'mouse' && show(hover)
      const leave = (e: PointerEvent) => e.pointerType === 'mouse' && show(rest)

      link.addEventListener('pointerenter', enter)
      link.addEventListener('pointerleave', leave)
      return () => {
        link.removeEventListener('pointerenter', enter)
        link.removeEventListener('pointerleave', leave)
      }
    },
    { scope: ref },
  )

  return (
    <EmailMenu subject={SUBJECT} body={BODY} className="flex">
      {(trigger) => (
        <Magnetic>
          <a ref={ref} className="btn btn-primary" {...trigger}>
            {/* Padded past the line so descenders are not clipped; the negative margin keeps the button's size. */}
            <span className="-my-[0.3em] grid overflow-hidden py-[0.3em]">
              <span data-roll className="[grid-area:1/1]">
                Start a project
              </span>
              <span data-roll aria-hidden="true" className="translate-y-[150%] [grid-area:1/1]">
                Start a project
              </span>
            </span>
          </a>
        </Magnetic>
      )}
    </EmailMenu>
  )
}
