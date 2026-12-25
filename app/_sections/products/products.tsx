'use client'
import Image, { type StaticImageData } from 'next/image'
import { useRef } from 'react'
import { gsap, SplitText, useGSAP } from '@/lib/gsap'
import { keepKerning } from '@/lib/kerning'
import { PAST } from '@/lib/roll'
import Magnetic from '@/components/motion/Magnetic'
import products from './data.json'
import react from '../skills/logos/react.svg'
import nodejs from '../skills/logos/nodejs.svg'
import mongodb from '../skills/logos/mongodb.svg'
import chrome from '../about/logos/chrome.svg'

/*
  Act 5, Proof. Device: reveal.
  The product stands in a browser window, framed as the Work cards frame theirs. The window opens with a clip-path
  wipe as the page scrolls while the page in it settles from a slight zoom; then its address types itself in and
  the extension's card drops in front of it, tipping as it lands. Beside it the name rises letter by letter, and
  the web app's stack sits in a one-row table like the Skills section's, its rules drawing in and its logos popping.
  Under a mouse the window faces the pointer and the card, nearer, drifts further. Masked grid behind.
*/

const [web, extension] = products

// The window bar's three dots take the usual window colours while the pointer is over the picture, as on the Work cards.
const LIGHTS = ['#ff5f57', '#febc2e', '#28c840']
const domain = new URL(web.actions[0].link).hostname.replace(/^www\./, '')

// The web app's stack, as its entry in data.json lists it, with the logos the Skills section shows.
const LOGOS: Record<string, { name: string; logo: StaticImageData }> = {
  'Node JS': { name: 'Node.js', logo: nodejs },
  React: { name: 'React', logo: react },
  MongoDB: { name: 'MongoDB', logo: mongodb },
}
const stack = web.skills.flatMap((skill) => LOGOS[skill] ?? [])

// GitHub's mark (Octicons' mark-github), drawn in the current colour.
const GITHUB_MARK =
  'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z'

function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />
    </svg>
  )
}

// How far the window turns toward the pointer (degrees) and how far the tile drifts with it (px).
const TILT_X = 3
const TILT_Y = 4
const DRIFT_X = 14
const DRIFT_Y = 10

export default function Products() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const frame = root.querySelector<HTMLElement>('[data-reveal="main"]')
      const tile = root.querySelector<HTMLElement>('[data-reveal="side"]')
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!frame || !tile) return
        // The window opens with the scroll: a wipe up from its foot while the page in it settles from a slight
        // zoom. By the end the clip stands off the window's edges, so its shadow shows once it is open.
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: frame, start: 'top 88%', end: 'top 30%', scrub: 0.6 },
        })
        tl.fromTo(frame, { clipPath: 'inset(100% -12% 0% -12%)' }, { clipPath: 'inset(-12% -12% -12% -12%)', duration: 1 })
          .fromTo(frame.querySelector('[data-shot]'), { scale: 1.18 }, { scale: 1, duration: 1.2 }, 0)

        // The extension's card drops in, tipping as it lands, once its place is on screen (the window's foot is
        // open by then), and Chrome's mark pops on its label as the stack's logos do; once the window is open its
        // address types itself in. Both go back if the page is scrolled back up past them.
        const back = 'play none none reverse'
        gsap
          .timeline({ scrollTrigger: { trigger: root.querySelector('[data-float]'), start: 'top 88%', toggleActions: back } })
          .fromTo(
            tile,
            { autoAlpha: 0, y: 56, rotate: 8, scale: 0.9 },
            { autoAlpha: 1, y: 0, rotate: 0, scale: 1, duration: 0.95, ease: 'back.out(1.7)' },
          )
          .fromTo(
            tile.querySelector('[data-mark]'),
            { scale: 0.3, rotate: -35 },
            { scale: 1, rotate: 0, duration: 0.7, ease: 'back.out(2.4)' },
            0.4,
          )
        gsap.fromTo(
          frame.querySelector('[data-url]'),
          { clipPath: 'inset(0% 100% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.8,
            ease: `steps(${domain.length})`,
            delay: 0.2,
            scrollTrigger: { trigger: frame, start: 'top 30%', toggleActions: back },
          },
        )

        // The name rises letter by letter through its box's soft foot once it is well on screen, and the rest of the
        // column follows in turn; the stack's rules draw in and its logos pop. The split loses the kerning
        // between the letters, which goes back once the display face is in.
        const name = root.querySelector('h2') as HTMLElement
        const split = SplitText.create(name, { type: 'chars' })
        let live = true
        document.fonts.ready.then(() => {
          if (live) keepKerning(name, split.chars as HTMLElement[])
        })
        gsap
          .timeline({ scrollTrigger: { trigger: root.querySelector('[data-copy]'), start: 'top 78%', once: true } })
          .from(split.chars, { yPercent: PAST, duration: 1, ease: 'expo.out', stagger: 0.045 }, 0)
          .from(root.querySelectorAll('[data-in]'), { autoAlpha: 0, y: 14, duration: 0.62, ease: 'power3.out', stagger: 0.06 }, 0.1)
          .from(root.querySelectorAll('[data-rule]'), { scaleX: 0, duration: 0.8, ease: 'power3.inOut', stagger: 0.08 }, 0.35)
          .from(root.querySelectorAll('[data-logo]'), { scale: 0.3, rotate: -35, duration: 0.7, ease: 'back.out(2.4)', stagger: 0.07 }, 0.45)

        return () => {
          live = false
          split.revert()
        }
      })

      // Under a mouse the window turns to face the pointer and the card, nearer, drifts with it. Transform only.
      mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const media = root.querySelector<HTMLElement>('[data-media]')
        const tilt = root.querySelector<HTMLElement>('[data-tilt]')
        const float = root.querySelector<HTMLElement>('[data-float]')
        if (!media || !tilt || !float) return
        gsap.set(tilt, { transformPerspective: 1400 })
        const to = (el: HTMLElement, prop: string) => gsap.quickTo(el, prop, { duration: 0.9, ease: 'power3.out' })
        const turnX = to(tilt, 'rotationX')
        const turnY = to(tilt, 'rotationY')
        const driftX = to(float, 'x')
        const driftY = to(float, 'y')
        const follow = (e: PointerEvent) => {
          const box = media.getBoundingClientRect()
          const nx = ((e.clientX - box.left) / box.width) * 2 - 1
          const ny = ((e.clientY - box.top) / box.height) * 2 - 1
          turnX(-ny * TILT_X)
          turnY(nx * TILT_Y)
          driftX(nx * DRIFT_X)
          driftY(ny * DRIFT_Y)
        }
        const settle = () => {
          turnX(0)
          turnY(0)
          driftX(0)
          driftY(0)
        }
        media.addEventListener('pointermove', follow)
        media.addEventListener('pointerleave', settle)
        return () => {
          media.removeEventListener('pointermove', follow)
          media.removeEventListener('pointerleave', settle)
        }
      })
    },
    { scope: ref },
  )

  const github = web.actions.find((a) => a.action === 'Github')

  return (
    <section ref={ref} id="product" aria-labelledby="product-title" className="wrap relative z-10 py-[var(--section)]">
      <div className="masked-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />

      {/* The text and the window start on one line. */}
      <div className="grid gap-14 1000:grid-cols-12 1000:items-start">
        <div data-copy className="1000:col-span-5">
          <p data-in className="font-medium text-accent-ink">
            My own product
          </p>
          <div className="mt-4">
            {/* The letters rise into the box through its soft foot (.soft-clip). */}
            <h2 id="product-title" className="display soft-clip text-[clamp(3rem,6.4vw,6rem)]">
              CoverAI
            </h2>
          </div>
          <p data-in className="mt-6 max-w-[40ch] text-lg leading-relaxed text-ink-soft">
            Upload your profile once, paste a job description, and get a cover letter written for that role. The
            Chrome extension reads the job page for you and answers the custom questions too.
          </p>
          {/* The web app's stack: one row of three, ruled like the Skills section's tools. */}
          <ul data-in aria-label="Stack" className="mt-8 grid grid-cols-3 border-t border-line">
            {stack.map(({ name, logo }) => (
              <li key={name} className="relative py-3">
                <span data-tool className="flex items-center gap-2.5 text-[0.975rem] font-medium">
                  <span className="tool-logo flex shrink-0">
                    <Image data-logo src={logo} alt="" height={20} className="h-5 w-auto" />
                  </span>
                  {name}
                </span>
                <span data-rule aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px origin-left bg-line" />
              </li>
            ))}
          </ul>
          {/* The app ends in the arrow in its circle that the page's other leading buttons have, turning toward
              where it leads under a mouse; the extension starts with Chrome's mark (the About section's file),
              which spins round once. */}
          <div data-in className="mt-9 flex flex-wrap items-center gap-3">
            <Magnetic>
              <a href={web.actions[0].link} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-arrow group">
                Open CoverAI
                <span className="sr-only"> (opens in a new tab)</span>
                <span className="btn-arrow-dot bg-white text-violet">
                  <Arrow className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:rotate-45 group-focus-visible:rotate-45" />
                </span>
              </a>
            </Magnetic>
            <a href={extension.actions[0].link} target="_blank" rel="noopener noreferrer" className="btn btn-ghost gap-2.5">
              <Image src={chrome} alt="" height={18} className="spin-mark h-[1.15rem] w-[1.15rem]" />
              Get the extension
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
          {/* The source: a smaller sibling of the ghost button above, led by GitHub's mark in the ink. Under a
              mouse the mark tips, as the tools' logos do, and the arrow steps toward where it leads. */}
          {github && (
            <div data-in className="mt-5">
              <a href={github.link} target="_blank" rel="noopener noreferrer" className="btn btn-ghost group gap-2.5 px-4 py-2.5 text-sm">
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="tool-mark h-[1.15rem] w-[1.15rem]">
                  <path d={GITHUB_MARK} />
                </svg>
                Source on GitHub
                <span className="sr-only"> (opens in a new tab)</span>
                <Arrow className="h-2.5 w-2.5 text-ink-soft transition-transform duration-150 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </div>
          )}
        </div>

        {/* The web app in its window, and the extension's card in front of its foot, set in from its right edge
            so the drift under a mouse never takes it past that edge. */}
        <div data-media className="group relative pb-[17%] 1000:col-span-7 1000:pb-[12%]">
          <div data-tilt>
            <div
              data-reveal="main"
              className="flex flex-col overflow-hidden rounded-[clamp(14px,1.4vw,22px)] bg-white shadow-[0_0_0_1px_rgba(20,6,40,0.08),0_30px_60px_-34px_rgba(20,6,40,0.55)]"
            >
              <div className="flex h-[clamp(22px,2vw,32px)] shrink-0 items-center gap-[4px] border-b border-black/[0.06] bg-[#f4f2f7] px-[2%]" aria-hidden="true">
                {LIGHTS.map((color, d) => (
                  <span key={color} className="relative h-[clamp(5px,0.45vw,8px)] w-[clamp(5px,0.45vw,8px)] rounded-full bg-black/[0.14]">
                    <span
                      className="absolute inset-0 rounded-full opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100"
                      style={{ backgroundColor: color, transitionDelay: `${d * 45}ms` }}
                    />
                  </span>
                ))}
                <span className="mx-auto flex items-center gap-1 rounded-full bg-white px-[clamp(8px,0.9vw,14px)] py-[1px] text-[clamp(8px,0.72vw,12px)] text-black/45 shadow-[0_0_0_1px_rgba(0,0,0,0.05)]">
                  <svg viewBox="0 0 10 12" className="h-[0.9em] w-[0.9em]" fill="currentColor">
                    <path d="M2 5V3.5a3 3 0 0 1 6 0V5h.5A1.5 1.5 0 0 1 10 6.5v4A1.5 1.5 0 0 1 8.5 12h-7A1.5 1.5 0 0 1 0 10.5v-4A1.5 1.5 0 0 1 1.5 5H2Zm1.5 0h3V3.5a1.5 1.5 0 0 0-3 0V5Z" />
                  </svg>
                  <span data-url>{domain}</span>
                </span>
                <span className="w-[clamp(18px,1.6vw,24px)]" />
              </div>
              <div className="relative aspect-[2286/1362] overflow-hidden">
                <Image
                  data-shot
                  src={web.image}
                  alt="CoverAI web app"
                  fill
                  sizes="(min-width: 1000px) 55vw, 90vw"
                  className="object-cover object-top"
                />
              </div>
            </div>
          </div>
          {/* The extension's store tile, mounted in a white card and named under it as the About section names
              it, with Chrome's mark. The tile is only 440px wide, so it is served as it is (not recompressed) and
              shown at about the width a sharp screen can draw from it. The card leads where "Get the extension"
              does, for a mouse; that button is the way there for keyboards and screen readers. Under a mouse
              the mark spins round once, as the button's does, and the arrow steps toward where it leads. */}
          <div data-float className="absolute bottom-0 right-[4%] w-[52%] 1000:w-[34%]">
            <a
              data-reveal="side"
              href={extension.actions[0].link}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={-1}
              aria-hidden="true"
              className="group/card block rounded-[clamp(12px,1.2vw,18px)] bg-white p-[clamp(4px,0.4vw,6px)] shadow-[0_0_0_1px_rgba(20,6,40,0.08),0_28px_56px_-24px_rgba(20,6,40,0.55)]"
            >
              <span className="relative block aspect-[440/280] overflow-hidden rounded-[clamp(8px,0.8vw,12px)]">
                <Image src={extension.image} alt="CoverAI Chrome extension" fill unoptimized className="object-cover" />
              </span>
              <span className="flex items-center gap-[0.55em] px-[0.45em] pb-[0.35em] pt-[0.7em] text-[clamp(0.7rem,0.8vw,0.85rem)] font-medium leading-none text-black/75">
                <span className="spin-mark flex shrink-0">
                  <Image data-mark src={chrome} alt="" className="h-[1.25em] w-[1.25em]" />
                </span>
                Chrome extension
                <Arrow className="ml-auto h-[0.85em] w-[0.85em] text-black/40 transition-transform duration-150 ease-out group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5" />
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
