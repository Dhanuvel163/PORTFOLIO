'use client'
import Image from 'next/image'
import { useRef, useState, type CSSProperties } from 'react'
import { gsap, ScrollTrigger, SplitText, useGSAP } from '@/lib/gsap'
import { keepKerningByWord } from '@/lib/kerning'
import { PAST } from '@/lib/roll'
import { Arrow } from '@/components/site/Contact'

type Project = {
  title: string
  summary: string
  skills: string[]
  image: string
  width: number
  height: number
  actions: { action: string; link: string; label: string }[]
}

// Where a project lives, as its address bar would show it; the stores by name.
const where = (url: string) => {
  const host = new URL(url).hostname.replace(/^www\./, '')
  if (host === 'apps.apple.com') return 'App Store'
  if (host === 'play.google.com') return 'Google Play'
  return host
}
const pad = (n: number) => String(n).padStart(2, '0')
const inStore = (p: Project) => /^(App Store|Google Play)$/.test(where(p.actions[0].link))
// A window takes its screenshot's own shape, so a wide page is never cut at the sides; an app's icon sits in 16:10.
const shape = (p: Project) => (inStore(p) ? 16 / 10 : p.width / p.height)

// The page's soft in-and-out curve for hover motion, as the footer's links and the email use.
const ROLL = 'duration-[600ms] ease-[cubic-bezier(0.65,0,0.35,1)]'

/*
  The archive: every project, as an index. The heading's letters rise through a soft foot, as the home page's names
  do. Each row carries its number, name, what it is, what it was built with and where it lives, over a hairline that
  draws in as the row comes up the screen. Under a mouse a row fills in softly from the left, its name rolls over to
  a copy of itself and steps in, its arrow turns violet, and the other rows dim; a browser window follows the
  pointer with the project's page in it, the next page wiping up over the last, leaning a little with the pointer's
  speed. On a touch screen each row carries its own window instead.
*/
export default function ProjectIndex({ projects }: { projects: Project[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<number | null>(null)
  const shown = useRef(0) // the last project shown in the window, kept while it fades out
  if (active !== null) shown.current = active

  useGSAP(
    () => {
      const root = ref.current
      const preview = previewRef.current
      if (!root || !preview) return
      const intro = root.querySelectorAll<HTMLElement>('[data-intro]')
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const name = root.querySelector<HTMLElement>('[data-name]')!
        const rows = gsap.utils.toArray<HTMLElement>('[data-row]', root)
        const rules = gsap.utils.toArray<HTMLElement>('[data-rule]', root)
        let split: SplitText | undefined
        let live = true

        gsap.set(rows, { autoAlpha: 0, y: 28 })
        gsap.set(rules, { scaleX: 0 })
        document.fonts.ready.then(() => {
          if (!live) return
          split = SplitText.create(name, { type: 'words, chars', aria: 'none' })
          keepKerningByWord(name, split.chars as HTMLElement[])
          gsap.set(intro, { visibility: 'visible', animation: 'none' })
          gsap
            .timeline({ delay: 0.1 })
            .from(split.chars, { yPercent: PAST, duration: 1.1, ease: 'expo.out', stagger: 0.04 }, 0)
            .from('[data-count]', { yPercent: 60, autoAlpha: 0, duration: 0.8, ease: 'power3.out' }, 0.35)
            .from('[data-lead]', { autoAlpha: 0, y: 14, duration: 0.62, ease: 'power3.out', stagger: 0.07 }, 0.3)
          // Rows come up in the order they reach the screen, each over its rule drawing in.
          ScrollTrigger.batch(rows, {
            start: 'top 94%',
            once: true,
            onEnter: (batch) => {
              gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07, overwrite: true })
              batch.forEach((row, i) =>
                gsap.to(row.querySelector('[data-rule]'), { scaleX: 1, duration: 1.1, ease: 'power3.inOut', delay: i * 0.07 }),
              )
            },
          })
        })
        return () => {
          live = false
          split?.revert()
        }
      })

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(intro, { visibility: 'visible', animation: 'none' })
      })

      // The window follows the pointer, leaning into its speed and settling upright once it stops.
      mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const x = gsap.quickTo(preview, 'x', { duration: 0.6, ease: 'power3.out' })
        const y = gsap.quickTo(preview, 'y', { duration: 0.6, ease: 'power3.out' })
        const lean = gsap.quickTo(preview, 'rotation', { duration: 0.8, ease: 'power3.out' })
        let last = 0
        let still = 0
        const move = (e: PointerEvent) => {
          // Never over the name being pointed at: the window waits just past its end, then follows to the right.
          const title = (e.target as Element | null)?.closest?.('.project-row')?.querySelector('[data-title]')
          const clear = title ? title.getBoundingClientRect().right + 56 : 0
          x(Math.min(Math.max(e.clientX + 32, clear), window.innerWidth - preview.offsetWidth - 16))
          y(e.clientY - preview.offsetHeight / 2)
          lean(gsap.utils.clamp(-7, 7, (e.clientX - last) * 0.35))
          last = e.clientX
          window.clearTimeout(still)
          still = window.setTimeout(() => lean(0), 90)
        }
        window.addEventListener('pointermove', move, { passive: true })
        return () => {
          window.removeEventListener('pointermove', move)
          window.clearTimeout(still)
        }
      })
    },
    { scope: ref },
  )

  const current = projects[shown.current]

  return (
    <div ref={ref}>
      <header>
        <p data-intro data-lead className="font-mono text-xs uppercase tracking-[0.14em] text-ink-soft">
          Index <span className="text-accent-ink">/</span> Client work
        </p>
        <h1 data-intro className="display mt-6 flex items-start gap-[0.12em] text-[clamp(3rem,10vw,9rem)]">
          <span data-name className="soft-clip inline-block">
            All projects
          </span>
          <span data-count className="num mt-[0.08em] text-[0.3em] text-accent-ink">
            ({projects.length})
          </span>
        </h1>
        <div className="mt-8 grid gap-6 800:grid-cols-12 800:items-end">
          <p data-intro data-lead className="max-w-[44ch] text-lg text-ink-soft 800:col-span-6">
            Enterprise platforms, mobile apps, internal tools and landing pages, built for companies and clients.
          </p>
          <p
            data-intro
            data-lead
            className="hidden font-mono text-xs uppercase tracking-[0.14em] text-ink-soft 800:col-span-6 800:block 800:text-right"
          >
            Hover a name to see the work
          </p>
        </div>
      </header>

      <div className="mt-16 800:mt-24" onPointerLeave={() => setActive(null)}>
        {/* Column names, as an index has them. */}
        <div
          aria-hidden="true"
          className="hidden grid-cols-12 gap-x-8 pb-4 font-mono text-xs uppercase tracking-[0.14em] text-ink-soft 800:grid"
        >
          <span className="col-span-1">No.</span>
          <span className="col-span-5">Project</span>
          <span className="col-span-3">What it is</span>
          <span className="col-span-2">Built with</span>
          <span className="col-span-1 text-right">Visit</span>
        </div>

        <ul data-intro className="relative">
          {projects.map((p, i) => {
            const action = p.actions[0]
            const place = where(action.link)
            const dim = active !== null && active !== i
            return (
              <li key={p.title} data-row className="relative">
                <span data-rule aria-hidden="true" className="absolute inset-x-0 top-0 h-px origin-left bg-line" />
                <a
                  href={action.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${p.title}: ${p.summary} Opens ${place} in a new tab.`}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className={`project-row group relative -mx-4 grid gap-x-8 gap-y-4 rounded-[18px] px-4 py-7 transition-opacity duration-300 ease-out 800:-mx-5 800:grid-cols-12 800:items-center 800:px-5 800:py-8 ${
                    dim ? '800:opacity-35' : ''
                  }`}
                >
                  {/* The soft fill, opened from the left. */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-1 inset-x-0 rounded-[18px] bg-[color-mix(in_srgb,var(--ink)_5%,transparent)] [clip-path:inset(0_100%_0_0_round_18px)] transition-[clip-path] ${ROLL} group-hover:[clip-path:inset(0_0_0_0_round_18px)] group-focus-visible:[clip-path:inset(0_0_0_0_round_18px)]`}
                  />

                  {/* On a touch screen: the number and where it lives over the project's own window. */}
                  <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.12em] text-ink-soft 800:hidden">
                    <span className="num">{pad(i + 1)}</span>
                    <span className="normal-case tracking-normal">{place}</span>
                  </div>
                  <div className="overflow-hidden rounded-[12px] bg-[#f4f3f6] shadow-[0_0_0_1px_var(--line),0_24px_48px_-28px_rgba(0,0,0,0.7)] 800:hidden">
                    <WindowBar host={place} />
                    <div className="relative overflow-hidden" style={{ aspectRatio: shape(p) }}>
                      <Shot project={p} sizes="92vw" />
                    </div>
                  </div>

                  <span className="num relative hidden font-mono text-sm text-ink-soft transition-colors duration-300 group-hover:text-accent-ink group-focus-visible:text-accent-ink 800:col-span-1 800:block">
                    {pad(i + 1)}
                  </span>
                  <h2 className="display-narrow relative text-[clamp(2rem,3.6vw,3.25rem)] 800:col-span-5">
                    <span
                      className={`inline-block transition-transform ${ROLL} 800:group-hover:translate-x-3 800:group-focus-visible:translate-x-3`}
                    >
                      <span aria-hidden="true" data-title className="foot-roll">
                        <span style={{ '--i': 0 } as CSSProperties}>
                          <span>{p.title}</span>
                          <span>{p.title}</span>
                        </span>
                      </span>
                      <span className="sr-only">{p.title}</span>
                    </span>
                  </h2>
                  <p className="relative text-ink-soft 800:col-span-3 800:text-[0.95rem] 800:leading-relaxed">{p.summary}</p>
                  <div className="relative text-sm text-ink-soft 800:col-span-2">
                    <p>{p.skills.join(', ')}</p>
                    <p className="mt-1.5 hidden font-mono text-xs text-ink-soft/80 800:block">{place}</p>
                  </div>
                  <span className="relative hidden justify-self-end 800:col-span-1 800:block">
                    <span
                      className={`grid h-12 w-12 place-items-center rounded-full text-ink shadow-[inset_0_0_0_1px_var(--line)] transition-[background-color,color,box-shadow] duration-300 group-hover:bg-[#9004ef] group-hover:text-[#f7f5fa] group-hover:shadow-none group-focus-visible:bg-[#9004ef] group-focus-visible:text-[#f7f5fa]`}
                    >
                      <Arrow
                        className={`h-4 w-4 transition-transform ${ROLL} group-hover:rotate-45 group-focus-visible:rotate-45`}
                      />
                    </span>
                  </span>
                </a>
              </li>
            )
          })}
          <li aria-hidden="true" className="relative h-px">
            <span data-rule className="absolute inset-x-0 top-0 h-px origin-left bg-line" />
          </li>
        </ul>
      </div>

      {/* Desktop: the window that follows the pointer. Decorative: on touch screens each row has its own. */}
      <div
        ref={previewRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-40 hidden w-[min(30vw,28rem)] [@media(hover:hover)_and_(pointer:fine)]:block"
      >
        <div
          className={`overflow-hidden rounded-[14px] bg-[#f4f3f6] shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_40px_80px_-30px_rgba(10,4,24,0.75)] transition-[opacity,transform] duration-300 ease-out ${
            active === null ? 'scale-[0.92] opacity-0' : 'scale-100 opacity-100'
          }`}
        >
          <WindowBar host={where(current.actions[0].link)} />
          {/* Its height eases to each page's shape as the next one wipes up. */}
          <div
            className={`relative overflow-hidden transition-[padding] ${ROLL}`}
            style={{ paddingTop: `${100 / shape(current)}%` }}
          >
            {projects.map((p, i) => (
              <div
                key={p.title}
                className={`absolute inset-0 overflow-hidden ${
                  shown.current === i
                    ? `z-10 scale-100 [clip-path:inset(0)] transition-[clip-path,transform] ${ROLL}`
                    : // Under the next one, it stays whole until that one has covered it.
                      'scale-[1.06] [clip-path:inset(100%_0_0_0)] transition-[clip-path,transform] delay-[600ms] duration-0'
                }`}
              >
                <Shot project={p} sizes="30vw" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/*
  What a window shows. A website shows its page from the top. An app has only its square icon, which a wide window
  would crop and blow up, so it sits whole in the middle as an app tile, over a blur of its own colours.
*/
function Shot({ project, sizes }: { project: Project; sizes: string }) {
  if (!inStore(project)) return <Image src={project.image} alt="" fill sizes={sizes} className="object-cover object-top" />
  return (
    <>
      <Image src={project.image} alt="" fill sizes="10rem" className="scale-150 object-cover opacity-70 blur-2xl saturate-150" />
      <div className="absolute inset-0 grid place-items-center">
        <div className="relative aspect-square h-[58%] overflow-hidden rounded-[22%] bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_24px_40px_-18px_rgba(10,4,24,0.55)]">
          <Image src={project.image} alt="" fill sizes="14rem" className="object-cover" />
        </div>
      </div>
    </>
  )
}

// A browser window's top: its three lights and the address.
function WindowBar({ host }: { host: string }) {
  return (
    <div className="flex h-8 items-center gap-1.5 border-b border-black/5 bg-white px-3">
      <span className="h-2 w-2 rounded-full bg-black/15" />
      <span className="h-2 w-2 rounded-full bg-black/15" />
      <span className="h-2 w-2 rounded-full bg-black/15" />
      <span className="mx-auto flex items-center gap-1 rounded-full bg-black/[0.04] px-3 py-[1px] text-[11px] text-black/55">
        <svg viewBox="0 0 10 12" className="h-[0.85em] w-[0.85em]" fill="currentColor" aria-hidden="true">
          <path d="M2 5V3.5a3 3 0 0 1 6 0V5h.5A1.5 1.5 0 0 1 10 6.5v4A1.5 1.5 0 0 1 8.5 12h-7A1.5 1.5 0 0 1 0 10.5v-4A1.5 1.5 0 0 1 1.5 5H2Zm1.5 0h3V3.5a1.5 1.5 0 0 0-3 0V5Z" />
        </svg>
        {host}
      </span>
      <span className="w-[26px]" />
    </div>
  )
}
