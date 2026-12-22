'use client'
import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'

/**
 * Pulls its child gently toward the pointer. Fine pointers only, off under reduced motion.
 * Strength stays in the 0.2 to 0.35 band; used on primary actions only.
 */
export default function Magnetic({ children, strength = 0.28 }: { children: React.ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const el = ref.current
      if (!el) return
      const mm = gsap.matchMedia()
      mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' })
        const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' })
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect()
          x((e.clientX - (r.left + r.width / 2)) * strength)
          y((e.clientY - (r.top + r.height / 2)) * strength)
        }
        const leave = () => {
          x(0)
          y(0)
        }
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerleave', leave)
        return () => {
          el.removeEventListener('pointermove', move)
          el.removeEventListener('pointerleave', leave)
        }
      })
    },
    { scope: ref },
  )

  return (
    <span ref={ref} className="inline-block will-change-transform">
      {children}
    </span>
  )
}
