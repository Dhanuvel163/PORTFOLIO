'use client'
import { useEffect, useRef, type ReactNode } from 'react'
import { ScrollTrigger } from '@/lib/gsap'

/*
  A section's background, drawn under the stack. The sections are drawn above the stack's canvas, so a
  background inside one would cover the stack: this box comes before the canvas in the page instead (see
  page.tsx), and is laid over the stretch of page its section takes up, a pinned section's spacer included.
  It is measured again whenever ScrollTrigger refreshes.
*/
export default function SectionBackdrop({ section, children }: { section: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = ref.current
    const el = document.getElementById(section)
    if (!box || !el) return
    const place = () => {
      // Pinned, the section sits in a spacer as tall as the section plus the scroll the pin lasts.
      const parent = el.parentElement
      const span = parent?.classList.contains('pin-spacer') ? parent : el
      const origin = box.offsetParent?.getBoundingClientRect().top ?? 0
      const r = span.getBoundingClientRect()
      box.style.top = `${r.top - origin}px`
      box.style.height = `${r.height}px`
    }
    place()
    ScrollTrigger.addEventListener('refresh', place)
    return () => ScrollTrigger.removeEventListener('refresh', place)
  }, [section])

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0">
      {children}
    </div>
  )
}
