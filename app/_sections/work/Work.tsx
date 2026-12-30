'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { scrollToTarget } from '@/lib/lenis'
import projects from '../projects/data.json'

/*
  Act 4, Range. Device: pan.
  Desktop: the section pins and the rail travels sideways, one pixel of rail per pixel of scroll.
  The cards hang from their top edge, like prints on a line: they lean back while the rail moves, swing
  through when it stops, and swing when a mouse brushes across them. A hovered card lifts and its
  window's lights come on. The count rolls like an odometer.
  Each site fills its card as a browser window; the app and the archive card stand on dark plates.
  Phones and reduced motion: a native swipe rail with snap points, and cards that hang still.
  The ground turns light as this act arrives (see HomeMotion).
*/

const featured = projects.filter((p) => p.starred)
const pad = (n: number) => String(n).padStart(2, '0')
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
// The filmstrip: the gap between its pictures (px, Tailwind gap-1) and how lit a picture out of view is.
const THUMB_GAP = 4
const DIM = 0.5

// The browser bar's three dots take the usual window colours while their card is hovered.
const LIGHTS = ['#ff5f57', '#febc2e', '#28c840']

/*
  The swing. Each card is a damped spring around its lean: LEAN degrees per px/s of rail speed, easing
  off toward MAX_LEAN for fast scrolls. While the rail slows, the slowing pushes it on (PUSH deg/s² per
  px/s²), so a hanging card's foot swings through when its rail stops. A mouse moving across a card pushes
  it by BRUSH deg/s per px moved. Neighbours get different stiffness, so they fall out of step the way real
  ones would. Under-damped: it swings through and settles. No card turns further than MAX_TURN.
*/
const LEAN = 0.0026
const MAX_LEAN = 3
const PUSH = 0.03
const BRUSH = 0.07
const STIFFNESS = [54, 62, 70]
const DAMPING = 3.6
const MAX_TURN = 6
// The first cards come in still swinging, as if just hung (deg/s).
const HUNG = [22, -17, 13]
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

// A hovered card's picture lifts off its caption.
const LIFT = 'transition-transform duration-500 ease-out motion-safe:group-hover:-translate-y-2'

/* The dark stage every project stands on: violet glow from below and a faint grid. */
function Plate({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[clamp(14px,1.4vw,22px)] bg-[#141119] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06),0_30px_60px_-34px_rgba(20,6,40,0.55)] ${LIFT} ${className}`}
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

  useGSAP(
    () => {
      const root = ref.current
      const rail = railRef.current
      if (!root || !rail) return
      const mm = gsap.matchMedia()

      // The count's digits are strips of 0 to 9; each moves up by its digit and eases there (CSS).
      // Along the filmstrip the frame slides with the rail, and each picture lights as the frame reaches it.
      const digits = Array.from(root.querySelectorAll<HTMLElement>('[data-digit]'))
      const strip = root.querySelector<HTMLElement>('[data-strip]')
      const thumbs = Array.from(root.querySelectorAll<HTMLElement>('[data-jump]'))
      const frame = root.querySelector<HTMLElement>('[data-frame]')
      let shown = ''
      let at = -1
      const setProgress = (p: number) => {
        const next = p * (featured.length - 1)
        if (Math.abs(next - at) < 0.002) return
        at = next
        if (frame) frame.style.transform = `translateX(calc(${at.toFixed(3)} * (100% + ${THUMB_GAP}px)))`
        thumbs.forEach((thumb, i) => (thumb.style.opacity = (DIM + (1 - DIM) * Math.max(0, 1 - Math.abs(at - i))).toFixed(3)))
        const count = pad(Math.round(at) + 1)
        if (count === shown) return
        shown = count
        digits.forEach((column, i) => (column.style.transform = `translateY(${-Number(count[i]) * 10}%)`))
      }
      // A click on a picture in the filmstrip goes to that project; each rail sets how.
      let goTo = (_i: number) => {}
      const jump = (e: MouseEvent) => {
        const thumb = (e.target as Element).closest<HTMLElement>('[data-jump]')
        if (thumb) goTo(Number(thumb.dataset.jump))
      }
      strip?.addEventListener('click', jump)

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

        // The swing (see the constants above). It reads the rail's own drawn speed, so it follows the
        // smoothing of the pan, and it writes nothing while every card hangs still. A swinging card gets
        // its own layer, so turning it never repaints the rail.
        const cards = Array.from(rail.querySelectorAll<HTMLElement>('[data-swing]'))
        const swing = cards.map((_, i) => ({ angle: 0, spin: 0, stiffness: STIFFNESS[i % STIFFNESS.length] }))
        let lastX = gsap.getProperty(rail, 'x') as number
        let speed = 0
        const step = (_time: number, deltaMs: number) => {
          const dt = Math.min(deltaMs, 40) / 1000
          if (dt <= 0) return
          const x = gsap.getProperty(rail, 'x') as number
          const moved = x - lastX
          lastX = x
          // A refresh can move the rail in one jump, which is not motion.
          const before = speed
          speed += ((Math.abs(moved) > 400 ? 0 : moved / dt) - speed) * Math.min(1, dt * 14)
          // Moving left (scrolling on), a hanging card's foot trails to the right: a turn to the left.
          // Slowing down from that pushes the foot on to the left: a turn to the right.
          const push = Math.abs(speed) < Math.abs(before) ? ((speed - before) / dt) * PUSH : 0
          const lean = MAX_LEAN * Math.tanh((speed * LEAN) / MAX_LEAN)
          swing.forEach((s, i) => {
            if (s.angle === 0 && s.spin === 0 && Math.abs(lean) < 0.01 && Math.abs(push) < 0.5) return
            s.spin += (s.stiffness * (lean - s.angle) - DAMPING * s.spin + push) * dt
            s.angle = gsap.utils.clamp(-MAX_TURN, MAX_TURN, s.angle + s.spin * dt)
            // Under a fiftieth of a degree the foot moves less than a pixel: call it still.
            const still = Math.abs(lean) < 0.01 && Math.abs(push) < 0.5 && Math.abs(s.angle) < 0.02 && Math.abs(s.spin) < 0.2
            if (still) s.angle = s.spin = 0
            cards[i].style.transform = still ? '' : `rotate(${s.angle.toFixed(3)}deg) translateZ(0)`
          })
        }
        gsap.ticker.add(step)

        // A mouse moving across a card pushes it the way it moves: to the right swings its foot right.
        const brush = (e: PointerEvent) => {
          if (e.pointerType !== 'mouse') return
          const card = (e.target as Element).closest<HTMLElement>('[data-swing]')
          const s = card ? swing[cards.indexOf(card)] : undefined
          if (s) s.spin -= gsap.utils.clamp(-60, 60, e.movementX) * BRUSH
        }
        rail.addEventListener('pointermove', brush)

        // As the act arrives, the first cards come in still swinging, as if just hung.
        ScrollTrigger.create({
          trigger: root,
          start: 'top 70%',
          once: true,
          onEnter: () => HUNG.forEach((kick, i) => swing[i] && (swing[i].spin += kick)),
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
        // The filmstrip glides the page to the point of the pan where that project is the count.
        goTo = (i) => {
          const st = tween.scrollTrigger
          if (st) scrollToTarget(st.start + ((st.end - st.start) * i) / (featured.length - 1))
        }
        return () => {
          goTo = () => {}
          gsap.ticker.remove(step)
          rail.removeEventListener('pointermove', brush)
          rail.removeEventListener('focusin', onFocus)
          cards.forEach((card) => (card.style.transform = ''))
        }
      })

      // Native swipe rail: the counter follows the rail's own scroll.
      mm.add('(max-width: 799px), (prefers-reduced-motion: reduce)', () => {
        const onScroll = () => {
          const max = rail.scrollWidth - rail.clientWidth
          setProgress(max > 0 ? rail.scrollLeft / max : 0)
        }
        onScroll()
        rail.addEventListener('scroll', onScroll, { passive: true })
        goTo = (i) => {
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          const left = ((rail.scrollWidth - rail.clientWidth) * i) / (featured.length - 1)
          rail.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' })
        }
        return () => {
          goTo = () => {}
          rail.removeEventListener('scroll', onScroll)
        }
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

      return () => strip?.removeEventListener('click', jump)
    },
    { scope: ref },
  )

  return (
    // overflow-clip, not hidden: a hidden box can still be scrolled by focus, which would shift the rail twice.
    <section ref={ref} id="work" aria-labelledby="work-title" className="relative z-10 overflow-clip">
      {/* A full screen only where the act pins (desktop); on a phone it keeps the acts' common gap (--section). */}
      <div className="flex flex-col gap-9 py-[var(--section)] 800:min-h-[100svh] 800:justify-center 800:gap-12 800:py-14">
        <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <h2 data-in id="work-title" className="display text-[clamp(2.8rem,6.2vw,6.5rem)]">
            Shipped & live
          </h2>

          <div data-in className="flex items-center gap-7 pb-[0.6em]">
            {/*
              The rail in small: the count, then each project's picture, with a frame that slides along as the rail
              does. Hidden from assistive tech, which has the cards themselves; with a mouse, a picture is a shortcut.
            */}
            <div className="hidden items-center gap-3.5 text-sm tabular-nums 500:flex" aria-hidden="true">
              <span className="inline-flex select-none font-medium text-ink">
                {pad(1)
                  .split('')
                  .map((digit, place) => (
                    <span key={place} className="h-[1lh] overflow-hidden">
                      <span
                        data-digit
                        className="flex flex-col transition-transform duration-500 ease-out motion-reduce:transition-none"
                        style={{ transform: `translateY(${-Number(digit) * 10}%)` }}
                      >
                        {DIGITS.map((d) => (
                          <span key={d}>{d}</span>
                        ))}
                      </span>
                    </span>
                  ))}
              </span>
              <span data-strip className="relative flex gap-1 [--thumb:clamp(16px,1.5vw,28px)]">
                {featured.map((project, i) => (
                  <button
                    key={project.title}
                    type="button"
                    tabIndex={-1}
                    data-jump={i}
                    className="relative aspect-[16/10] w-[var(--thumb)] overflow-hidden rounded-[3px] bg-white shadow-[0_0_0_1px_rgba(20,6,40,0.12)] transition-opacity duration-150 ease-out hover:!opacity-100"
                    style={{ opacity: i ? DIM : 1 }}
                  >
                    {isStoreLink(project.actions[0].link) ? (
                      <span className="absolute inset-0 grid place-items-center bg-[#141119]">
                        <Image src={project.image} alt="" width={20} height={20} className="h-[64%] w-auto rounded-[24%]" />
                      </span>
                    ) : (
                      <Image src={project.image} alt="" fill sizes="28px" className="object-cover object-top" />
                    )}
                  </button>
                ))}
                <span
                  data-frame
                  className="pointer-events-none absolute left-0 top-0 aspect-[16/10] w-[var(--thumb)] rounded-[3px] shadow-[0_0_0_2px_var(--bg),0_0_0_3.5px_var(--ink)]"
                />
              </span>
            </div>
            <Link href="/projects" className="btn btn-ghost btn-arrow group relative">
              All {projects.length} projects
              <span className="btn-arrow-dot bg-ink text-canvas">
                <Arrow />
              </span>
              {/* The hover fill: the same button in the other colours, opened from the arrow's circle. */}
              <span aria-hidden="true" className="btn-fill">
                All {projects.length} projects
                <span className="btn-arrow-dot bg-violet text-white">
                  <Arrow className="transition-transform duration-200 ease-out group-hover:rotate-45 group-focus-visible:rotate-45" />
                </span>
              </span>
            </Link>
          </div>
        </div>

        {/*
          --card is the card width. On desktop it is also capped by the viewport height, so the pinned act
          (heading, plate, caption) fits a short laptop screen. Plates are 16:10. Below 800px the rail scrolls
          sideways, and a box that scrolls one way clips the other way too, so a card that lifts on touch (LIFT, 8px)
          would lose its top: room for the lift is padded in and taken back by the margin, and nothing moves.
        */}
        <ul
          ref={railRef}
          className="wrap -mt-2 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 pt-2 [--card:min(82vw,30rem)] [scrollbar-width:none] 800:mt-0 800:gap-[2.5vw] 800:pt-0 800:[--card:min(40vw,48rem,calc((100svh_-_27rem)_*_1.6))] motion-safe:800:w-max motion-safe:800:snap-none motion-safe:800:overflow-visible motion-safe:800:pb-0"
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
                <a href={action.link} target="_blank" rel="noopener noreferrer" data-swing className="group block origin-top">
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
                    <div
                      className={`flex aspect-[16/10] flex-col overflow-hidden rounded-[clamp(14px,1.4vw,22px)] bg-white shadow-[0_0_0_1px_rgba(20,6,40,0.08),0_30px_60px_-34px_rgba(20,6,40,0.55)] ${LIFT}`}
                    >
                      <div className="flex h-[clamp(20px,1.9vw,30px)] shrink-0 items-center gap-[3px] border-b border-black/[0.06] bg-[#f4f2f7] px-[2.2%]">
                        {LIGHTS.map((color, d) => (
                          <span key={color} className="relative h-[clamp(4px,0.42vw,7px)] w-[clamp(4px,0.42vw,7px)] rounded-full bg-black/[0.14]">
                            <span
                              className="absolute inset-0 rounded-full opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100"
                              style={{ backgroundColor: color, transitionDelay: `${d * 45}ms` }}
                            />
                          </span>
                        ))}
                        <span className="mx-auto flex items-center gap-1 rounded-full bg-white px-[clamp(6px,0.8vw,12px)] py-[1px] text-[clamp(7px,0.66vw,11px)] text-black/55 shadow-[0_0_0_1px_rgba(0,0,0,0.05)]">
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
            <Link href="/projects" data-swing className="group block origin-top">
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
