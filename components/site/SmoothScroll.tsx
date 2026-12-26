'use client'
import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { scrollInput, setLenis } from '@/lib/lenis'

/*
  Lenis driven from gsap.ticker (not its own rAF loop) and feeding ScrollTrigger,
  as the gsap-web skill prescribes. Off under reduced motion: native scrolling only.
*/
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Every wheel and touch input passes the page's gates first (lib/lenis.ts): Skills steps through its layers.
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, autoRaf: false, virtualScroll: scrollInput })
    setLenis(lenis)
    lenis.on('scroll', ScrollTrigger.update)
    const raf = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(raf)
      lenis.destroy()
      setLenis(null)
    }
  }, [])

  return null
}
