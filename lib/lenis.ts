import type Lenis from 'lenis'

// Single Lenis instance, set by SmoothScroll. Null under reduced motion.
let instance: Lenis | null = null

export const setLenis = (l: Lenis | null) => {
  instance = l
}

export function scrollToTarget(target: string | HTMLElement | number) {
  if (instance) {
    instance.scrollTo(target, { duration: 1.4 })
    return
  }
  if (typeof target === 'number') {
    window.scrollTo({ top: target })
  } else {
    const el = typeof target === 'string' ? document.querySelector(target) : target
    el?.scrollIntoView()
  }
}
