'use client'
import dynamic from 'next/dynamic'

// three.js stays out of the server bundle and off the critical path.
const StackCanvas = dynamic(() => import('./StackCanvas'), { ssr: false })

export default function StackLayer() {
  return <StackCanvas />
}
