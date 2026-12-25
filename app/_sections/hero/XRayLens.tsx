'use client'
import { useRef, type ReactNode } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'

/*
  The hero's x-ray lens. A circle follows the pointer and shows what the hero is made of: each
  element's box with its real size, and the code that draws it (portrait, name, the line under it,
  the actions and the 3D stack), on a violet-tinted ground.
  Wide screens with a mouse only (the layout where the portrait and the stack's desktop pose are),
  off under reduced motion. The real cursor stays, and the lens closes over links and buttons.
  Cost: the layer is laid out the first time the lens opens and drawn once; after that the lens moves
  by transforms alone, and nothing runs while the pointer is outside the hero.
*/

const SHOWN =
  '(min-width: 1000px) and (min-aspect-ratio: 9/10) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

// Excerpts from the files that draw the hero.
const CODE = {
  portrait: `// Portrait.tsx
<picture>
  <source media={SHOWN} srcSet={srcSet} />
  <img
    src={BLANK}
    alt="Portrait of Dhanavel R"
    fetchPriority="high"
    decoding="async"
    className="object-contain object-bottom"
  />
</picture>

// The shoulders fade out above the name.
mask-image: linear-gradient(
  #000 46%,
  rgba(0, 0, 0, 0.55) 68%,
  rgba(0, 0, 0, 0.18) 84%,
  transparent 97%
)`,
  nameJsx: `<h1 className="display whitespace-nowrap
  text-[clamp(2rem,9vw,11rem)]">
  Dhanavel R<span className="text-violet">.</span>
</h1>`,
  nameCss: `.display {
  font-family: var(--font-display);
  font-variation-settings: 'wdth' 125;
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 0.94;
}`,
  intro: `<p className="max-w-[34ch] text-xl text-ink-soft">
  Full stack developer. I design and build web,
  mobile and AI products, from the database up.`,
  stack: `// lib/stack.ts
export const LAYERS = ['Interface', 'Intelligence',
  'Services', 'Data', 'Infrastructure']

// StackScene.ts: built in code, no model file
this.renderer = new THREE.WebGLRenderer({ canvas,
  antialias: true, alpha: true,
  powerPreference: 'high-performance' })
this.renderer.toneMapping = THREE.ACESFilmicToneMapping

// Studio lighting: warm-white key, violet rim
// from behind, cool fill from below.
const key = new THREE.DirectionalLight('#fff6ee', 2.4)
const rim = new THREE.DirectionalLight('#b47cff', 3.6)
const fill = new THREE.DirectionalLight('#9aa8ff', 0.7)

tick(dt: number) {
  this.pose = mixPose(this.pose, target, k)
  slab.chassis.color.copy(PALETTE.graphite).lerp(PALETTE.violet, a)
  this.renderer.render(this.scene, this.camera)
}`,
  tokens: `/* globals.css */
:root {
  --night: #0e0c13;
  --paper: #efedf3;
  --accent: #9004ef;
  --accent-ink: #b47cff;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --gutter: clamp(1.25rem, 4vw, 3.5rem);
}`,
  scroll: `// SmoothScroll.tsx
const lenis = new Lenis({ lerp: 0.1, autoRaf: false })
lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add(raf)`,
}

// Comments, strings, then JSX tags and numbers: just enough colour to read as code.
const TOKEN = /(\/\/.*|\/\*.*?\*\/)|('[^'\n]*'|"[^"\n]*")|(<\/?[A-Za-z][\w.]*|\/?>|#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|vw|%)?)/g

function Code({ children }: { children: string }) {
  const out: ReactNode[] = []
  const re = new RegExp(TOKEN.source, 'g')
  let last = 0
  for (let m = re.exec(children); m; m = re.exec(children)) {
    const at = m.index
    if (at > last) out.push(children.slice(last, at))
    out.push(
      <span key={at} className={m[1] ? 'opacity-50' : m[2] ? 'text-accent-ink' : 'text-ink'}>
        {m[0]}
      </span>,
    )
    last = at + m[0].length
  }
  out.push(children.slice(last))
  return <pre className="font-mono">{out}</pre>
}

// An element's box, outlined, with its tag and live size above it.
function Box({ id, tag, children, pad = 'p-3' }: { id: string; tag: string; children?: ReactNode; pad?: string }) {
  return (
    <div data-box={id} data-tag={tag} className="absolute hidden border border-[rgba(180,124,255,0.34)]">
      <span data-size className="absolute bottom-full left-[-1px] mb-1.5 whitespace-nowrap font-mono text-[10.5px] leading-none tracking-wide text-accent-ink">
        {tag}
      </span>
      {children && <div className={`h-full overflow-hidden ${pad}`}>{children}</div>}
    </div>
  )
}

type Rect = { x: number; y: number; w: number; h: number }

export default function XRayLens() {
  const ref = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const layer = ref.current
      const hero = layer?.parentElement
      if (!layer || !hero) return
      const mover = layer.querySelector<HTMLElement>('[data-mover]')!
      const win = layer.querySelector<HTMLElement>('[data-window]')!
      const inner = layer.querySelector<HTMLElement>('[data-inner]')!
      const ring = layer.querySelector<HTMLElement>('[data-ring]')!
      const mm = gsap.matchMedia()

      mm.add(SHOWN, () => {
        const lens = { open: 0 }
        let radius = 0
        let px = 0 // pointer, viewport px
        let py = 0
        let x = 0 // lens centre, hero px, eased toward the pointer
        let y = 0
        let wanted = false
        let built = false
        let ticking = false
        let jump = true

        // Lay the boxes over the hero's real elements, measured where they rest now.
        const place = () => {
          const hr = hero.getBoundingClientRect()
          inner.style.width = `${hr.width}px`
          inner.style.height = `${hr.height}px`
          radius = mover.offsetWidth / 2
          const rel = (r?: DOMRect | null): Rect | null =>
            r && r.width > 0 && r.height > 0 ? { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height } : null
          const ink = (el: Element | null) => {
            if (!el) return null
            const range = document.createRange()
            range.selectNodeContents(el)
            return range.getBoundingClientRect()
          }
          const put = (id: string, b: Rect | null, label?: string) => {
            const el = inner.querySelector<HTMLElement>(`[data-box="${id}"], [data-free="${id}"]`)
            if (!el) return
            if (!b) {
              el.style.display = 'none'
              return
            }
            Object.assign(el.style, { display: 'block', left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` })
            const size = el.querySelector<HTMLElement>('[data-size]')
            if (size) size.textContent = label ?? `${el.dataset.tag}  ${Math.round(b.w)} × ${Math.round(b.h)}`
          }

          const portrait = rel(hero.querySelector('[data-portrait-sink]')?.parentElement?.getBoundingClientRect())
          const name = rel(ink(hero.querySelector('h1')))
          const intro = rel(hero.querySelector('p[data-rise]')?.getBoundingClientRect())
          const actions = rel(hero.querySelector('div[data-rise]')?.getBoundingClientRect())
          const gutter = parseFloat(getComputedStyle(hero).paddingLeft) || 0
          // Where the stack stands in its desktop pose (StackScene: fx 0.5, fy 0.18), at the top of the page.
          const stack = { x: 0.59 * hr.width, y: 0.15 * window.innerHeight, w: 0.41 * hr.width - gutter, h: 0.52 * window.innerHeight }

          put('portrait', portrait)
          put('name', name)
          put('intro', intro)
          put('actions', actions)
          put('stack', stack, '<canvas>  WebGL')
          // Loose code in the open space between them.
          const tx = (portrait ? portrait.x + portrait.w : gutter) + 56
          const tw = stack.x - 40 - tx
          put('tokens', tw >= 260 ? { x: tx, y: Math.max(0.2 * window.innerHeight, 120), w: tw, h: 170 } : null)
          const sx = intro ? intro.x + intro.w + 56 : 0
          const sw = intro && actions ? actions.x - 48 - sx : 0
          put('scroll', intro && sw >= 300 ? { x: sx, y: intro.y, w: sw, h: 80 } : null)
        }

        const render = () => {
          win.style.clipPath = `circle(${(lens.open * radius).toFixed(1)}px at 50% 50%)`
          ring.style.transform = `scale(${lens.open.toFixed(3)})`
        }

        const tick = (_time: number, deltaMs: number) => {
          const hr = hero.getBoundingClientRect()
          if (py < hr.top || py >= hr.bottom) want(false) // scrolled out from under a still pointer
          const k = jump ? 1 : 1 - Math.exp((-Math.min(deltaMs, 50) / 1000) * 8)
          jump = false
          x += (px - hr.left - x) * k
          y += (py - hr.top - y) * k
          mover.style.transform = `translate3d(${(x - radius).toFixed(1)}px, ${(y - radius).toFixed(1)}px, 0)`
          inner.style.transform = `translate3d(${(radius - x).toFixed(1)}px, ${(radius - y).toFixed(1)}px, 0)`
        }

        const want = (on: boolean) => {
          if (on === wanted) return
          wanted = on
          if (on) {
            if (!built) {
              layer.style.display = 'block'
              built = true
            }
            place()
            if (!ticking) {
              ticking = true
              jump = lens.open === 0 // appear under the pointer, not slide in from the last spot
              gsap.ticker.add(tick)
            }
            gsap.to(lens, { open: 1, duration: 0.55, ease: 'power3.out', overwrite: true, onUpdate: render })
          } else {
            gsap.to(lens, {
              open: 0,
              duration: 0.3,
              ease: 'power2.in',
              overwrite: true,
              onUpdate: render,
              onComplete: () => {
                gsap.ticker.remove(tick)
                ticking = false
              },
            })
          }
        }

        const onMove = (e: PointerEvent) => {
          if (e.pointerType === 'touch') return
          px = e.clientX
          py = e.clientY
          const t = e.target instanceof Element ? e.target : null
          want(
            !!t && hero.contains(t) && !t.closest('a, button, [data-lens-off]') && !hero.querySelector('[data-lens-off][data-open]'),
          )
        }
        const onLeave = () => want(false)
        window.addEventListener('pointermove', onMove, { passive: true })
        document.documentElement.addEventListener('mouseleave', onLeave)
        const resize = new ResizeObserver(() => built && place())
        resize.observe(hero)
        // The name writes itself in and the line under it rises on load, in about two seconds: measure again once
        // they have settled.
        let live = true
        document.fonts.ready.then(() => gsap.delayedCall(2.4, () => live && built && place()))

        return () => {
          live = false
          window.removeEventListener('pointermove', onMove)
          document.documentElement.removeEventListener('mouseleave', onLeave)
          resize.disconnect()
          gsap.ticker.remove(tick)
          gsap.killTweensOf(lens)
          layer.style.display = ''
          win.style.clipPath = ''
          ring.style.transform = ''
        }
      })
    },
    { scope: ref },
  )

  // Clipped at the hero's sides, which are the window's: near the right edge the lens would otherwise reach past the
  // window and make the page scroll sideways. Clip, not hidden, so it still reaches below the hero as it opens there.
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 hidden overflow-x-clip">
      <div data-mover className="absolute left-0 top-0 size-[clamp(10.5rem,15vw,15rem)] will-change-transform">
        <div
          data-window
          className="absolute inset-0 bg-[color-mix(in_srgb,var(--accent)_8%,var(--night))] [clip-path:circle(0px_at_50%_50%)]"
        >
          <div data-inner className="absolute left-0 top-0 text-[12.5px] leading-[1.5] text-ink-soft will-change-transform">
            {/* The page gutters. */}
            <i className="absolute inset-y-0 left-[var(--gutter)] w-px bg-[rgba(180,124,255,0.18)]" />
            <i className="absolute inset-y-0 right-[var(--gutter)] w-px bg-[rgba(180,124,255,0.18)]" />

            <Box id="portrait" tag="<picture>">
              <Code>{CODE.portrait}</Code>
            </Box>
            <Box id="name" tag="<h1>">
              <div className="flex gap-12">
                <Code>{CODE.nameJsx}</Code>
                <Code>{CODE.nameCss}</Code>
              </div>
            </Box>
            <Box id="intro" tag="<p>" pad="px-3">
              <Code>{CODE.intro}</Code>
            </Box>
            <Box id="actions" tag="<a> × 2" />
            <Box id="stack" tag="<canvas>">
              <Code>{CODE.stack}</Code>
            </Box>
            <div data-free="tokens" className="absolute hidden overflow-hidden opacity-70">
              <Code>{CODE.tokens}</Code>
            </div>
            <div data-free="scroll" className="absolute hidden overflow-hidden opacity-70">
              <Code>{CODE.scroll}</Code>
            </div>
          </div>
        </div>
        <div data-ring className="absolute inset-0 scale-0 rounded-full shadow-[inset_0_0_0_1px_rgba(239,237,243,0.28)]" />
      </div>
    </div>
  )
}
