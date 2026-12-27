'use client'
import Image, { type StaticImageData } from 'next/image'
import { useRef, type CSSProperties, type MouseEvent } from 'react'
import { gsap, SplitText, useGSAP } from '@/lib/gsap'
import { keepKerning } from '@/lib/kerning'
import { scrollToTarget } from '@/lib/lenis'
import { PAST } from '@/lib/roll'
import Magnetic from '@/components/motion/Magnetic'
import products from './data.json'
import react from '../skills/logos/react.svg'
import nodejs from '../skills/logos/nodejs.svg'
import mongodb from '../skills/logos/mongodb.svg'
import nextjs from '../skills/logos/nextjs.svg'
import gemini from '../skills/logos/gemini.svg'
import golang from './logos/go.svg'
import play from './logos/google-play.svg'
import chrome from '../about/logos/chrome.svg'

/*
  Act 5, Proof. Device: stacked stages.
  My own products, each on its own stage: a card in the product's own colours, its words on one side and its site
  in a browser window shown whole, with its store card (the Chrome extension's tile, or the Android app in a
  phone's shape) over its lower corner. It opens as the Work act does, the title on the left and, on the
  right, each product's icon and name leading to it. On a wide, tall enough screen the cards stack as the page
  scrolls: each holds near the top while the next comes up over it, and sinks back and dims under it, a sliver of
  each left showing above the next. Elsewhere they simply follow one another.
  As a card comes up its window rises into place and the page in it settles; then the store card drops in,
  tipping as it lands, and the window's address types itself in. The name rises letter by letter, and the stack
  sits in a one-row table like the Skills section's, its rules drawing in and its logos popping. Under a mouse the
  window and the store card drift with the pointer, the card further.
*/

type Tool = { name: string; logo: StaticImageData }
type Picture = { src: string; alt: string; width: number; height: number }
type Product = {
  id: string
  name: string
  // Where it runs, for the rail over its name.
  platforms: string
  icon: string
  blurb: string
  // Three things it does, in the product's own words where it has them.
  points: string[]
  site: string
  shot: Picture
  stack: Tool[]
  store: Picture & {
    kind: 'chrome' | 'play'
    href: string
    button: string
    label: string
    // A store tile too small to recompress is served as it is.
    raw?: boolean
  }
  source?: string
  // The card's colours: its ground and a glow behind the window, and the text, rules and accent on it.
  theme: { bg: string; glow: string; ink: string; soft: string; line: string; accent: string }
}

// A light card, after the page's paper; a dark one, after the night.
const LIGHT = { ink: '#141118', soft: '#5a5466', line: 'rgba(20, 17, 24, 0.12)', accent: '#7a03cc' }
const DARK = { ink: '#f1eff8', soft: '#a9a3bd', line: 'rgba(241, 239, 248, 0.14)', accent: '#b47cff' }

const [web, extension] = products

// CoverAI's stack, as its entry in data.json lists it, with the logos the Skills section shows.
const LOGOS: Record<string, Tool> = {
  'Node JS': { name: 'Node.js', logo: nodejs },
  React: { name: 'React', logo: react },
  MongoDB: { name: 'MongoDB', logo: mongodb },
}

const PRODUCTS: Product[] = [
  {
    id: 'nami',
    name: 'Nami',
    platforms: 'Web · Android',
    icon: '/images/products/icons/nami.png',
    // Nami's own white, with the teal of its wallet.
    theme: { ...LIGHT, bg: '#f9f9f7', glow: 'rgba(22, 170, 150, 0.2)' },
    blurb:
      'An expense tracker made for India. Log a purchase by typing, by voice or from a photo of the receipt, or let the Android app read your bank texts. Budgets, bill splits and net worth sit in the same place.',
    points: [
      'Type it, say it, scan the receipt or import a statement',
      'Budgets that warn you at 50, 90 and 100%',
      'Bill splits for trips, and family groups',
    ],
    site: 'https://nami.lt/',
    shot: { src: '/images/products/nami_web.jpg', alt: 'Nami website', width: 2286, height: 1362 },
    stack: [
      { name: 'React Native', logo: react },
      { name: 'Next.js', logo: nextjs },
      { name: 'Go', logo: golang },
    ],
    store: {
      kind: 'play',
      href: 'https://play.google.com/store/apps/details?id=com.dhanuram99.nami',
      button: 'Get it on Google Play',
      label: 'Android app',
      src: '/images/products/nami_android.jpg',
      alt: 'Nami Android app',
      width: 720,
      height: 1440,
    },
  },
  {
    id: 'inspistor',
    name: 'Inspistor',
    platforms: 'Web · Chrome',
    icon: '/images/products/icons/inspistor.png',
    // Inspistor's own night, with its violet.
    theme: { ...DARK, bg: '#0d0b18', glow: 'rgba(108, 92, 255, 0.42)' },
    blurb:
      'A bookmark manager for everything you save. One click files a page under the project it belongs to, with a voice note on why. Then ask Inspi.Ai to find, sort or tidy your links; nothing changes until you press Apply.',
    points: [
      'Ask Inspi.Ai to find, sort or tidy your links',
      'Nested folders, voice notes and checklists',
      'One library across Chrome, the web and Android',
    ],
    site: 'https://inspistor.nami.lt/',
    shot: { src: '/images/products/inspistor_web.jpg', alt: 'Inspistor website', width: 2286, height: 1362 },
    stack: [
      { name: 'Next.js', logo: nextjs },
      { name: 'Node.js', logo: nodejs },
      { name: 'Gemini', logo: gemini },
    ],
    store: {
      kind: 'chrome',
      href: 'https://chromewebstore.google.com/detail/inspistor-ai-bookmark-man/ieiklfhipbampblcmopinjcoipgghgml',
      button: 'Get the extension',
      label: 'Chrome extension',
      src: '/images/products/inspistor_ext.jpg',
      alt: 'Inspistor Chrome extension',
      width: 1280,
      height: 800,
    },
  },
  {
    id: 'coverai',
    name: 'CoverAI',
    platforms: 'Web · Chrome',
    icon: '/images/products/icons/coverai.png',
    // CoverAI's rose, with its red.
    theme: { ...LIGHT, bg: '#fbf0ef', glow: 'rgba(226, 72, 72, 0.18)' },
    blurb:
      'Upload your profile once, paste a job description, and get a cover letter written for that role. The Chrome extension reads the job page for you and answers the custom questions too.',
    points: [
      'A cover letter written for each job description',
      'Answers to the application’s own questions',
      'Reads the job page for you, from Chrome',
    ],
    site: web.actions[0].link,
    shot: { src: web.image, alt: 'CoverAI web app', width: 2286, height: 1362 },
    stack: web.skills.flatMap((skill) => LOGOS[skill] ?? []),
    store: {
      kind: 'chrome',
      href: extension.actions[0].link,
      button: 'Get the extension',
      label: 'Chrome extension',
      src: extension.image,
      alt: 'CoverAI Chrome extension',
      width: 440,
      height: 280,
      raw: true,
    },
    source: web.actions.find((a) => a.action === 'Github')?.link,
  },
]

const MARKS = { chrome, play }

// The window bar's three dots take the usual window colours while the pointer is over the picture, as on the Work cards.
const LIGHTS = ['#ff5f57', '#febc2e', '#28c840']
const host = (url: string) => new URL(url).hostname.replace(/^www\./, '')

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

// How far, under a mouse, the window and its store card drift with the pointer (px): the card, nearer, further.
const DRIFT = { window: [8, 6], card: [18, 12] }

// Two digits, as the Skills rail counts.
const pad = (n: number) => String(n).padStart(2, '0')

// The header's products glide to their own.
function glide(e: MouseEvent<HTMLAnchorElement>, id: string) {
  e.preventDefault()
  scrollToTarget(`#${id}`)
}

// Where the cards stack: a wide screen tall enough for a whole card (globals.css, .product-card).
const STACKS = '(min-width: 1000px) and (min-height: 760px)'

export default function Products() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const items = gsap.utils.toArray<HTMLElement>('[data-product]', root)
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // The header comes in, the products' links following the title.
        const intro = root.querySelector<HTMLElement>('[data-intro]')
        if (intro) {
          gsap.from(intro.children, {
            autoAlpha: 0,
            y: 14,
            duration: 0.62,
            ease: 'power3.out',
            stagger: 0.08,
            scrollTrigger: { trigger: intro, start: 'top 85%', once: true },
          })
        }

        let live = true
        const splits = items.map((item) => {
          const frame = item.querySelector<HTMLElement>('[data-window]')!
          const tile = item.querySelector<HTMLElement>('[data-reveal="side"]')!
          const domain = item.querySelector<HTMLElement>('[data-url]')!

          // As the card comes up the screen, its window rises into place and the page in it settles from a slight
          // zoom, with the scroll.
          gsap
            .timeline({
              defaults: { ease: 'none' },
              scrollTrigger: { trigger: item, start: 'top bottom', end: 'top 25%', scrub: 0.6 },
            })
            .fromTo(frame, { yPercent: 14 }, { yPercent: 0 })
            .fromTo(frame.querySelector('[data-shot]'), { scale: 1.14 }, { scale: 1 }, 0)

          // Once the card is well up, the store card drops in, tipping as it lands, and its store's mark pops on
          // its label as the stack's logos do; the window's address types itself in. Both go back if the page is
          // scrolled back up past them.
          const back = 'play none none reverse'
          gsap
            .timeline({ scrollTrigger: { trigger: item, start: 'top 45%', toggleActions: back } })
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
            .fromTo(
              domain,
              { clipPath: 'inset(0% 100% 0% 0%)' },
              { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: `steps(${domain.textContent?.length ?? 12})` },
              0.1,
            )

          // The name rises letter by letter through its box's soft foot, and the rest of the words follow in turn;
          // the stack's rules draw in and its logos pop. The split loses the kerning between the letters, which goes
          // back once the display face is in.
          const name = item.querySelector('h3') as HTMLElement
          const split = SplitText.create(name, { type: 'chars' })
          document.fonts.ready.then(() => {
            if (live) keepKerning(name, split.chars as HTMLElement[])
          })
          gsap
            .timeline({ scrollTrigger: { trigger: item, start: 'top 60%', once: true } })
            .from(split.chars, { yPercent: PAST, duration: 1, ease: 'expo.out', stagger: 0.045 }, 0)
            .from(item.querySelectorAll('[data-in]'), { autoAlpha: 0, y: 14, duration: 0.62, ease: 'power3.out', stagger: 0.06 }, 0.1)
            .from(item.querySelectorAll('[data-rule]'), { scaleX: 0, duration: 0.8, ease: 'power3.inOut', stagger: 0.08 }, 0.35)
            .from(item.querySelectorAll('[data-logo]'), { scale: 0.3, rotate: -35, duration: 0.7, ease: 'back.out(2.4)', stagger: 0.07 }, 0.45)
          return split
        })

        return () => {
          live = false
          splits.forEach((split) => split.revert())
        }
      })

      // Where the cards stack, each one under the next sinks back and dims as the next comes up over it.
      mm.add(`${STACKS} and (prefers-reduced-motion: no-preference)`, () => {
        items.slice(0, -1).forEach((item, i) => {
          const next = items[i + 1]
          const top = parseFloat(getComputedStyle(next).top) || 0
          gsap
            .timeline({
              defaults: { ease: 'none' },
              scrollTrigger: { trigger: next, start: 'top bottom', end: `top ${top}px`, scrub: true },
            })
            .to(item.querySelector('[data-card]'), { scale: 0.94 })
            .to(item.querySelector('[data-shade]'), { opacity: 0.5 }, 0)
        })
      })

      // Under a mouse the window and its store card drift with the pointer, the card further. Transform only.
      mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const offs = items.map((item) => {
          const card = item.querySelector<HTMLElement>('[data-card]')!
          const to = (el: HTMLElement, prop: string) => gsap.quickTo(el, prop, { duration: 0.9, ease: 'power3.out' })
          const parts = [
            { el: item.querySelector<HTMLElement>('[data-drift]')!, by: DRIFT.window },
            { el: item.querySelector<HTMLElement>('[data-float]')!, by: DRIFT.card },
          ].map(({ el, by }) => ({ x: to(el, 'x'), y: to(el, 'y'), by }))
          const follow = (e: PointerEvent) => {
            const box = card.getBoundingClientRect()
            const nx = ((e.clientX - box.left) / box.width) * 2 - 1
            const ny = ((e.clientY - box.top) / box.height) * 2 - 1
            parts.forEach(({ x, y, by }) => {
              x(nx * by[0])
              y(ny * by[1])
            })
          }
          const settle = () => parts.forEach(({ x, y }) => (x(0), y(0)))
          card.addEventListener('pointermove', follow)
          card.addEventListener('pointerleave', settle)
          return () => {
            card.removeEventListener('pointermove', follow)
            card.removeEventListener('pointerleave', settle)
          }
        })
        return () => offs.forEach((off) => off())
      })
    },
    { scope: ref },
  )

  return (
    <section ref={ref} id="product" aria-labelledby="product-title" className="wrap relative z-10 py-[var(--section)]">
      {/* The act's title, laid out as the Work act's: the title on the left, and on the right each product's icon
          and name, which glide to it. Over the title its folder, as a terminal names it. */}
      <header data-intro className="mb-[clamp(2.5rem,7vh,4.5rem)] flex flex-wrap items-end justify-between gap-x-10 gap-y-7">
        <div>
          <p aria-hidden="true" className="font-mono text-sm leading-none tracking-[0.02em] text-ink-soft">
            ~/my-products
          </p>
          <h2 id="product-title" className="display mt-5 text-[clamp(2.8rem,6.2vw,6.5rem)]">
            Built solo.
          </h2>
        </div>
        <nav aria-label="My own products" className="1000:pb-[0.6em]">
          <ul className="flex flex-wrap gap-2 500:gap-2.5">
            {PRODUCTS.map(({ id, name, icon }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={(e) => glide(e, id)}
                  className="btn btn-ghost group gap-2.5 py-1.5 pl-1.5 pr-3.5 text-sm 500:pr-4"
                >
                  <Image src={icon} alt="" width={28} height={28} className="h-7 w-7 rounded-[9px]" />
                  {name}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="hidden h-2.5 w-2.5 text-ink-soft transition-transform duration-150 ease-out group-hover:translate-y-0.5 group-focus-visible:translate-y-0.5 500:block"
                  >
                    <path d="M8 2.5v11M3.5 9L8 13.5 12.5 9" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <div className="flex flex-col gap-[clamp(1.25rem,3vh,2rem)]">
        {PRODUCTS.map((product, i) => (
          <ProductCard key={product.id} product={product} place={i} />
        ))}
      </div>
    </section>
  )
}

// One product on its own stage: a card in its own colours, its words on one side and, on the other, its window
// shown whole with its store card over its lower corner.
function ProductCard({ product, place }: { product: Product; place: number }) {
  const { id, name, platforms, blurb, points, site, shot, stack, store, source, theme } = product
  const phone = store.kind === 'play'
  const titleId = `${id}-title`
  // The card's own page tokens, so everything in it (text, rules, the ghost buttons) takes its colours.
  const colours = {
    '--card-bg': theme.bg,
    '--glow': theme.glow,
    '--ink': theme.ink,
    '--ink-soft': theme.soft,
    '--line': theme.line,
    '--accent-ink': theme.accent,
  } as CSSProperties

  return (
    <article
      id={id}
      data-product
      aria-labelledby={titleId}
      className="product-card"
      style={{ '--i': place } as CSSProperties}
    >
      <div data-card className="product-card-body" style={colours}>
        <div aria-hidden="true" className="product-card-glow" />
        <div aria-hidden="true" className="product-card-grid" />

        <div className="relative grid h-full 1000:grid-cols-12">
          {/* The words: what it is at the top, what it is made of and the ways in at the foot. Under the window
              until the card is wide enough to set them side by side. */}
          <div data-copy className="flex min-w-0 flex-col gap-8 p-[clamp(1.5rem,3.6vw,3.25rem)] pt-0 1000:col-span-5 1000:justify-between 1000:gap-10 1000:pr-0 1000:pt-[clamp(1.5rem,3.6vw,3.25rem)]">
            <div>
              {/* The rail over the name, as the Skills act's: where it stands in the run, and where it runs. */}
              <div
                data-in
                aria-hidden="true"
                className="flex items-center justify-between gap-4 font-mono text-xs uppercase leading-none tracking-[0.08em] text-ink-soft"
              >
                <span className="tabular-nums">
                  <span className="text-ink">{pad(place + 1)}</span> / {pad(PRODUCTS.length)}
                </span>
                {platforms}
              </div>
              <div className="mt-5">
                {/* The letters rise into the box through its soft foot (.soft-clip). */}
                <h3 id={titleId} className="display soft-clip text-[clamp(2.75rem,5.4vw,5.25rem)]">
                  {name}
                </h3>
              </div>
              <p data-in className="mt-5 max-w-[40ch] text-[1.0625rem] leading-relaxed text-ink-soft">
                {blurb}
              </p>
              {/* What it does, in three lines, each ticked in the accent. Left out on a phone, where the blurb says
                  it already, and where a stacked card has no room for them. */}
              <ul className="product-points mt-7 hidden gap-3 text-[0.975rem] font-medium 750:grid [@media(min-width:1000px)_and_(max-height:859px)]:hidden">
                {points.map((point) => (
                  <li key={point} data-in className="flex items-start gap-3">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="mt-[0.2em] h-4 w-4 shrink-0 text-accent-ink"
                    >
                      <path d="M3.5 8.5l3 3L12.5 5" />
                    </svg>
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              {/* The stack: one row of three, ruled like the Skills section's tools. Thirds, unless a longer name
                  (React Native) needs more: then its column takes what it needs. On a phone, too narrow for one
                  row, the names wrap between two rules instead. */}
              <ul
                data-in
                aria-label="Stack"
                className="flex flex-wrap gap-x-6 gap-y-1 border-y border-line py-2 750:grid 750:grid-cols-[repeat(3,minmax(max-content,1fr))] 750:gap-0 750:border-b-0 750:py-0"
              >
                {stack.map(({ name: tool, logo }) => (
                  <li key={tool} className="relative py-2 750:py-3 750:pr-3">
                    <span data-tool className="flex items-center gap-2.5 whitespace-nowrap text-[0.975rem] font-medium">
                      <span className="tool-logo flex shrink-0">
                        <Image data-logo src={logo} alt="" height={20} className="h-5 w-auto" />
                      </span>
                      {tool}
                    </span>
                    <span data-rule aria-hidden="true" className="absolute inset-x-0 bottom-0 hidden h-px origin-left bg-line 750:block" />
                  </li>
                ))}
              </ul>
              {/* The product ends in the arrow in its circle that the page's other leading buttons have, turning
                  toward where it leads under a mouse; the store starts with its mark (Chrome's is the About
                  section's file), which spins round once. */}
              <div data-in className="mt-6 flex flex-wrap items-center gap-3">
                <Magnetic>
                  <a href={site} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-arrow group">
                    Open {name}
                    <span className="sr-only"> (opens in a new tab)</span>
                    <span className="btn-arrow-dot bg-white text-violet">
                      <Arrow className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:rotate-45 group-focus-visible:rotate-45" />
                    </span>
                  </a>
                </Magnetic>
                <a href={store.href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost gap-2.5">
                  <Image src={MARKS[store.kind]} alt="" height={18} className="spin-mark h-[1.15rem] w-[1.15rem]" />
                  {store.button}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                {/* The source: a quieter sibling, GitHub's mark alone in a circle, which tips under a mouse. */}
                {source && (
                  <a
                    href={source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ghost h-12 w-12 justify-center p-0"
                  >
                    <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="tool-mark h-5 w-5">
                      <path d={GITHUB_MARK} />
                    </svg>
                    <span className="sr-only">Source on GitHub (opens in a new tab)</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* The product's site, whole in its window, and its store card hanging over the window's lower corner.
              First in the card until the words can stand beside it. */}
          <div
            data-media
            className="group relative order-first px-[clamp(1.5rem,3.6vw,3.25rem)] pb-[clamp(3rem,12vw,4.5rem)] pt-[clamp(1.5rem,3.6vw,3.25rem)] 1000:order-none 1000:col-span-7 1000:flex 1000:items-center 1000:py-[clamp(2.5rem,7%,4.5rem)] 1000:pl-[11%]"
          >
            <div className="relative w-full 1000:mx-auto 1000:max-w-[68rem]">
              <div data-drift>
                <div
                  data-window
                  className="flex flex-col overflow-hidden rounded-[clamp(12px,1.2vw,18px)] bg-white shadow-[0_0_0_1px_rgba(20,6,40,0.08),0_40px_80px_-30px_rgba(20,6,40,0.55)]"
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
                    <span className="ml-[22%] flex items-center gap-1 rounded-full bg-white px-[clamp(8px,0.9vw,14px)] py-[1px] text-[clamp(8px,0.72vw,12px)] text-black/55 shadow-[0_0_0_1px_rgba(0,0,0,0.05)]">
                      <svg viewBox="0 0 10 12" className="h-[0.9em] w-[0.9em]" fill="currentColor">
                        <path d="M2 5V3.5a3 3 0 0 1 6 0V5h.5A1.5 1.5 0 0 1 10 6.5v4A1.5 1.5 0 0 1 8.5 12h-7A1.5 1.5 0 0 1 0 10.5v-4A1.5 1.5 0 0 1 1.5 5H2Zm1.5 0h3V3.5a1.5 1.5 0 0 0-3 0V5Z" />
                      </svg>
                      <span data-url>{host(site)}</span>
                    </span>
                  </div>
                  <div className="relative overflow-hidden" style={{ aspectRatio: `${shot.width} / ${shot.height}` }}>
                    <Image
                      data-shot
                      src={shot.src}
                      alt={shot.alt}
                      fill
                      sizes="(min-width: 1000px) 52vw, 92vw"
                      className="object-cover object-top"
                    />
                  </div>
                </div>
              </div>
              {/* The store card: the extension's tile, or the Android app in a phone's shape, mounted in a white card
                  and named under it with its store's mark (the mark alone on a phone). The card leads where the store
                  button does, for a mouse; that button is the way there for keyboards and screen readers. Under a
                  mouse the mark spins round once, as the button's does, and the arrow steps toward where it leads. */}
              <div
                data-float
                className={`absolute -bottom-[12%] -left-[3%] 1000:-left-[9%] ${
                  phone ? 'w-[24%] 1000:w-[max(21%,7.75rem)]' : 'w-[44%] 1000:w-[38%]'
                }`}
              >
                <a
                  data-reveal="side"
                  href={store.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={-1}
                  aria-hidden="true"
                  className={`group/card block bg-white p-[clamp(4px,0.4vw,6px)] shadow-[0_0_0_1px_rgba(20,6,40,0.08),0_28px_56px_-20px_rgba(20,6,40,0.6)] ${
                    phone ? 'rounded-[clamp(16px,1.8vw,26px)]' : 'rounded-[clamp(12px,1.2vw,18px)]'
                  }`}
                >
                  <span
                    className={`relative block overflow-hidden ${phone ? 'rounded-[clamp(12px,1.4vw,20px)]' : 'rounded-[clamp(8px,0.8vw,12px)]'}`}
                    style={{ aspectRatio: `${store.width} / ${store.height}` }}
                  >
                    <Image
                      src={store.src}
                      alt={store.alt}
                      fill
                      unoptimized={store.raw}
                      sizes={phone ? '(min-width: 1000px) 14vw, 30vw' : '(min-width: 1000px) 26vw, 50vw'}
                      className="object-cover"
                    />
                  </span>
                  <span className="flex items-center gap-[0.55em] whitespace-nowrap px-[0.45em] pb-[0.35em] pt-[0.7em] text-[clamp(0.7rem,0.8vw,0.85rem)] font-medium leading-none text-black/75">
                    <span className="spin-mark flex shrink-0">
                      <Image data-mark src={MARKS[store.kind]} alt="" className="h-[1.25em] w-[1.25em]" />
                    </span>
                    <span className="hidden 750:inline">{store.label}</span>
                    <Arrow className="ml-auto h-[0.85em] w-[0.85em] shrink-0 text-black/40 transition-transform duration-150 ease-out group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5" />
                  </span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Darkens the card as the next one comes up over it. */}
        <div aria-hidden="true" data-shade className="product-card-shade" />
      </div>
    </article>
  )
}
