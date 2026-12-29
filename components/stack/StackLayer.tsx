'use client'
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'

// three.js stays out of the server bundle and off the critical path.
const StackCanvas = dynamic(() => import('./StackCanvas'), { ssr: false })

/*
  The stack's code (~165 KB) waits until the hero's intro text has painted (Hero fires 'hero:shown'), so it never
  competes with the first screen. A 3 s fallback covers any path where that event does not come. Under reduced motion
  the stack is not drawn at all, so it is not downloaded either.
*/
export default function StackLayer() {
  const [go, setGo] = useState(false)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const start = () => setGo(true)
    window.addEventListener('hero:shown', start, { once: true })
    const t = window.setTimeout(start, 3000)
    return () => {
      window.removeEventListener('hero:shown', start)
      window.clearTimeout(t)
    }
  }, [])
  return go ? <StackCanvas /> : null
}
