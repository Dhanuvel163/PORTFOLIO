'use client'
import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { stack, LAYERS } from '@/lib/stack'
import { StackScene } from './StackScene'

/** Fixed full-screen WebGL layer behind the page. Renders nothing if WebGL is unavailable. */
export default function StackCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const tagsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    // Reduced motion: the stack is decorative, so it simply is not drawn.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      canvas.style.display = 'none'
      return
    }

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const onPointer = (e: PointerEvent) => {
      stack.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      stack.pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    if (finePointer) window.addEventListener('pointermove', onPointer, { passive: true })

    let unmounted = false
    let stop = () => {}
    // The scene builds in short slices, so the page stays responsive while it loads.
    StackScene.create(canvas, () => unmounted).then(
      (scene) => {
        if (!scene) return
        if (unmounted) {
          scene.dispose()
          return
        }
        scene.setTags(Array.from(tagsRef.current?.children ?? []) as HTMLElement[])
        Object.assign(window, { __stackScene: scene, __stackState: stack }) // TEMP pixel-diff hook, remove

        const onResize = () => scene.resize()
        window.addEventListener('resize', onResize)

        // Same clock as Lenis and ScrollTrigger, so the stack never lags the scroll by a frame.
        const tick = (_time: number, deltaMs: number) => scene.tick(Math.min(deltaMs, 50) / 1000)
        gsap.ticker.add(tick)

        stop = () => {
          gsap.ticker.remove(tick)
          window.removeEventListener('resize', onResize)
          scene.dispose()
        }
      },
      () => {
        // No WebGL: the page reads fine without the stack.
        canvas.style.display = 'none'
      },
    )

    return () => {
      unmounted = true
      window.removeEventListener('pointermove', onPointer)
      stop()
    }
  }, [])

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 h-full w-full" />
      <div ref={tagsRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5]">
        {LAYERS.map((name) => (
          <span
            key={name}
            className="absolute left-0 top-0 flex items-center gap-3 whitespace-nowrap text-sm font-medium tracking-wide text-ink opacity-0 will-change-transform"
          >
            {name}
            <span className="block h-px w-8 bg-current" />
          </span>
        ))}
      </div>
    </>
  )
}
