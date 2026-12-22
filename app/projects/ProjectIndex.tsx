'use client'
import Image from 'next/image'
import { useRef, useState } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'

type Project = {
  title: string
  summary: string
  skills: string[]
  image: string
  actions: { action: string; link: string; label: string }[]
}

/*
  Index list. On fine pointers a preview follows the cursor over the list;
  on touch screens each row carries its own thumbnail.
*/
export default function ProjectIndex({ projects }: { projects: Project[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<number | null>(null)

  useGSAP(
    () => {
      const root = ref.current
      const preview = previewRef.current
      if (!root || !preview) return
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(root.querySelectorAll('li'), {
          autoAlpha: 0,
          y: 14,
          duration: 0.62,
          ease: 'power3.out',
          stagger: 0.05,
          delay: 0.15,
        })
      })

      mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const x = gsap.quickTo(preview, 'x', { duration: 0.55, ease: 'power3.out' })
        const y = gsap.quickTo(preview, 'y', { duration: 0.55, ease: 'power3.out' })
        const move = (e: PointerEvent) => {
          x(e.clientX + 28)
          y(e.clientY - preview.offsetHeight / 2)
        }
        window.addEventListener('pointermove', move, { passive: true })
        return () => window.removeEventListener('pointermove', move)
      })
    },
    { scope: ref },
  )

  return (
    <div ref={ref} className="mt-16 800:mt-24" onPointerLeave={() => setActive(null)}>
      <ul className="border-b border-line">
        {projects.map((p, i) => {
          const action = p.actions[0]
          return (
            <li key={p.title} className="border-t border-line">
              <a
                href={action.link}
                target="_blank"
                rel="noopener noreferrer"
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className={`group grid gap-x-8 gap-y-3 py-7 transition-opacity duration-200 ease-out 800:grid-cols-12 800:items-baseline 800:py-9 ${
                  active !== null && active !== i ? '800:opacity-40' : ''
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] bg-line 800:hidden">
                  <Image src={p.image} alt="" fill sizes="90vw" className="object-cover object-top" />
                </div>
                <h2 className="display-narrow text-[clamp(1.8rem,4vw,3.4rem)] 800:col-span-5">{p.title}</h2>
                <p className="text-ink-soft 800:col-span-4">{p.summary}</p>
                <p className="text-sm text-ink-soft 800:col-span-3 800:text-right">{p.skills.join(', ')}</p>
              </a>
            </li>
          )
        })}
      </ul>

      {/* Desktop cursor preview. Decorative: the same image is in each row on touch screens. */}
      <div
        ref={previewRef}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-40 hidden aspect-[16/10] w-[min(28vw,26rem)] overflow-hidden rounded-[6px] shadow-[0_30px_60px_-25px_rgba(0,0,0,0.6)] transition-opacity duration-200 ease-out [@media(hover:hover)_and_(pointer:fine)]:block ${
          active === null ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {projects.map((p, i) => (
          <Image
            key={p.title}
            src={p.image}
            alt=""
            fill
            sizes="28vw"
            className={`object-cover object-top transition-[opacity,transform] duration-200 ease-out ${
              active === i ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
