'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { scrollToTarget } from '@/lib/lenis'
import projects from '../projects/data.json'

/*
  Act 4, Range. Device: pan.
  Desktop: the section pins and the rail travels sideways, one pixel of rail per pixel of scroll.
  Each site fills its card as a browser window; the app and the archive card stand on dark plates.
  Phones and reduced motion: a native swipe rail with snap points.
  The ground turns light as this act arrives (see HomeMotion).
*/

const featured = projects.filter((p) => p.starred)
const pad = (n: number) => String(n).padStart(2, '0')
const domainOf = (link: string) => new URL(link).hostname.replace(/^www\./, '')
const isStoreLink = (link: string) => /apps\.apple\.com|play\.google\.com/.test(link)

function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />
    </svg>
  )
}

/* The dark stage every project stands on: violet glow from below and a faint grid. */
function Plate({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[clamp(14px,1.4vw,22px)] bg-[#141119] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06),0_30px_60px_-34px_rgba(20,6,40,0.55)] ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-70 transition-opacity duration-500 ease-out group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(85% 75% at 50% 100%, rgba(144,4,239,0.6), rgba(144,4,239,0.12) 55%, transparent 80%), radial-gradient(60% 40% at 50% 0%, rgba(190,150,255,0.14), transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 70% at 50% 40%, #000 30%, transparent 100%)',
          maskImage: 'radial-gradient(ellipse 75% 70% at 50% 40%, #000 30%, transparent 100%)',
        }}
      />
      {children}
    </div>
  )
}

export default function Work() {
  const ref = useRef<HTMLElement>(null)
  const railRef = useRef<HTMLUListElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      const rail = railRef.current
      if (!root || !rail) return
      const mm = gsap.matchMedia()

      const setProgress = (p: number) => {
        gsap.set(barRef.current, { scaleX: p })
        if (countRef.current) countRef.current.textContent = pad(Math.round(p * (featured.length - 1)) + 1)
      }

      mm.add('(min-width: 800px) and (prefers-reduced-motion: no-preference)', () => {
        const travel = () => Math.max(0, rail.scrollWidth - window.innerWidth)
        const tween = gsap.to(rail, {
          x: () => -travel(),
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: () => `+=${travel()}`,
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => setProgress(self.progress),
          },
        })

        // The app icon drifts against the pan inside its plate, so the plate reads as depth.
        rail.querySelectorAll<HTMLElement>('[data-drift]').forEach((el) => {
          gsap.fromTo(
            el,
            { xPercent: 5 },
            {
              xPercent: -5,
              ease: 'none',
              scrollTrigger: {
                trigger: el.closest('li'),
                containerAnimation: tween,
                start: 'left right',
                end: 'right left',
                scrub: true,
              },
            },
          )
        })

        // A focused link inside a transformed rail never scrolls into view on its own.
        // Move the page to the scroll position that brings it on screen.
        const onFocus = (e: FocusEvent) => {
          const item = (e.target as HTMLElement).closest('li')
          const st = tween.scrollTrigger
          if (!item || !st) return
          const t = Math.min(1, Math.max(0, (item.offsetLeft - window.innerWidth * 0.1) / travel()))
          scrollToTarget(st.start + (st.end - st.start) * t)
        }
        rail.addEventListener('focusin', onFocus)
        return () => rail.removeEventListener('focusin', onFocus)
      })

      // Native swipe rail: the counter follows the rail's own scroll.
      mm.add('(max-width: 799px), (prefers-reduced-motion: reduce)', () => {
        const onScroll = () => {
          const max = rail.scrollWidth - rail.clientWidth
          setProgress(max > 0 ? rail.scrollLeft / max : 0)
        }
        onScroll()
        rail.addEventListener('scroll', onScroll, { passive: true })
        return () => rail.removeEventListener('scroll', onScroll)
      })

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(root.querySelectorAll('[data-in]'), {
          autoAlpha: 0,
          y: 14,
          duration: 0.62,
          ease: 'power3.out',
          stagger: 0.06,
          scrollTrigger: { trigger: root, start: 'top 70%', once: true },
        })
      })
    },
    { scope: ref },
  )

  return (
    // overflow-clip, not hidden: a hidden box can still be scrolled by focus, which would shift the rail twice.
    <section ref={ref} id="work" aria-labelledby="work-title" className="relative z-10 overflow-clip">
      <div className="flex min-h-[100svh] flex-col justify-center gap-9 py-20 800:gap-12 800:py-14">
        <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <h2 data-in id="work-title" className="display text-[clamp(2.8rem,6.2vw,6.5rem)]">
            Selected work
          </h2>

          <div data-in className="flex items-center gap-8 pb-[0.6em]">
            <div className="hidden items-center gap-4 text-sm tabular-nums text-ink-soft 500:flex" aria-hidden="true">
              <span ref={countRef} className="text-ink">
                01
              </span>
              <span className="relative h-px w-[clamp(5rem,9vw,9rem)] overflow-hidden bg-line">
                <span ref={barRef} className="absolute inset-0 origin-left scale-x-0 bg-ink" />
              </span>
              <span>{pad(featured.length)}</span>
            </div>
            <Link href="/projects" className="btn btn-ghost group">
              All {projects.length} projects
              <Arrow className="transition-transform duration-200 ease-out group-hover:rotate-45" />
            </Link>
          </div>
        </div>

        {/*
          --card is the card width. On desktop it is also capped by the viewport height, so the pinned act
          (heading, plate, caption) fits a short laptop screen. Plates are 16:10.
        */}
        <ul
          ref={railRef}
          className="wrap flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 [--card:min(82vw,30rem)] [scrollbar-width:none] 800:gap-[2.5vw] 800:[--card:min(40vw,48rem,calc((100svh_-_27rem)_*_1.6))] motion-safe:800:w-max motion-safe:800:snap-none motion-safe:800:overflow-visible motion-safe:800:pb-0"
          style={{ scrollPaddingInline: 'var(--gutter)' }}
        >
          {featured.map((project, i) => {
            const action = project.actions[0]
            const app = isStoreLink(action.link)
            return (
              <li
                key={project.title}
                data-in={i < 3 ? '' : undefined}
                className="w-[var(--card)] shrink-0 snap-start"
              >
                <a href={action.link} target="_blank" rel="noopener noreferrer" className="group block">
                  {app ? (
                    // An app ships as an icon, not a page: stand it in the middle of a dark plate.
                    <Plate className="aspect-[16/10]">
                      <div data-drift className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                        <div className="relative aspect-square w-[28%] overflow-hidden rounded-[23%] shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_24px_50px_-16px_rgba(0,0,0,0.8)] transition-transform duration-500 ease-out motion-safe:group-hover:-translate-y-1.5 motion-safe:group-hover:scale-[1.03]">
                          <Image src={project.image} alt={`${project.title} app icon`} fill sizes="12vw" className="object-cover" />
                        </div>
                        <span className="rounded-full bg-white/[0.07] px-3 py-1 text-[11px] font-medium tracking-wide text-white/60">
                          iOS app
                        </span>
                      </div>
                    </Plate>
                  ) : (
                    // A site fills its card edge to edge, framed only by a slim browser bar.
                    <div className="flex aspect-[16/10] flex-col overflow-hidden rounded-[clamp(14px,1.4vw,22px)] bg-white shadow-[0_0_0_1px_rgba(20,6,40,0.08),0_30px_60px_-34px_rgba(20,6,40,0.55)]">
                      <div className="flex h-[clamp(20px,1.9vw,30px)] shrink-0 items-center gap-[3px] border-b border-black/[0.06] bg-[#f4f2f7] px-[2.2%]">
                        {[0, 1, 2].map((d) => (
                          <span key={d} className="h-[clamp(4px,0.42vw,7px)] w-[clamp(4px,0.42vw,7px)] rounded-full bg-black/[0.14]" />
                        ))}
                        <span className="mx-auto flex items-center gap-1 rounded-full bg-white px-[clamp(6px,0.8vw,12px)] py-[1px] text-[clamp(7px,0.66vw,11px)] text-black/45 shadow-[0_0_0_1px_rgba(0,0,0,0.05)]">
                          <svg aria-hidden="true" viewBox="0 0 10 12" className="h-[0.9em] w-[0.9em]" fill="currentColor">
                            <path d="M2 5V3.5a3 3 0 0 1 6 0V5h.5A1.5 1.5 0 0 1 10 6.5v4A1.5 1.5 0 0 1 8.5 12h-7A1.5 1.5 0 0 1 0 10.5v-4A1.5 1.5 0 0 1 1.5 5H2Zm1.5 0h3V3.5a1.5 1.5 0 0 0-3 0V5Z" />
                          </svg>
                          {domainOf(action.link)}
                        </span>
                        <span className="w-[clamp(18px,1.6vw,24px)]" />
                      </div>
                      <div className="relative flex-1 overflow-hidden">
                        <Image
                          src={project.image}
                          alt={`${project.title} website`}
                          fill
                          sizes="(min-width: 800px) 40vw, 82vw"
                          className="origin-top object-cover object-top transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.03]"
                        />
                      </div>
                    </div>
                  )}

                  <div className="mt-6 px-[clamp(0.5rem,1vw,1rem)]">
                    <div className="flex items-center justify-between gap-5">
                      <h3 className="display-narrow min-w-0 text-2xl 800:text-[clamp(1.5rem,2vw,2rem)]">{project.title}</h3>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink shadow-[inset_0_0_0_1px_var(--line)] transition-colors duration-200 ease-out group-hover:bg-violet group-hover:text-white group-hover:shadow-none">
                        <Arrow className="transition-transform duration-200 ease-out group-hover:rotate-45" />
                      </span>
                    </div>
                    <p className="mt-2 max-w-[46ch] text-[0.95rem] leading-relaxed text-ink-soft">{project.summary}</p>
                    <ul aria-label="Built with" className="mt-4 flex flex-wrap gap-1.5">
                      {project.skills.map((skill) => (
                        <li
                          key={skill}
                          className="rounded-full px-3 py-1 text-xs font-medium text-ink-soft shadow-[inset_0_0_0_1px_var(--line)]"
                        >
                          {skill}
                        </li>
                      ))}
                    </ul>
                  </div>
                </a>
              </li>
            )
          })}

          <li className="w-[calc(var(--card)*0.62)] shrink-0 snap-start">
            <Link href="/projects" className="group block">
              <Plate className="flex h-[calc(var(--card)*0.625)] flex-col justify-between p-[clamp(1.25rem,2vw,2rem)]">
                <span className="relative text-sm tabular-nums text-white/50">{pad(projects.length)} in the archive</span>
                <span className="relative flex items-end justify-between gap-4">
                  <span className="display-narrow text-[clamp(1.6rem,2.6vw,2.6rem)] text-white">
                    See all
                    <br />
                    projects
                  </span>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-night transition-colors duration-200 ease-out group-hover:bg-violet group-hover:text-white">
                    <Arrow className="transition-transform duration-200 ease-out group-hover:rotate-45" />
                  </span>
                </span>
              </Plate>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  )
}
