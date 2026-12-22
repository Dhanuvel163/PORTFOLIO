'use client'
import Image from 'next/image'
import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import Magnetic from '@/components/motion/Magnetic'
import products from './data.json'

/*
  Act 5, Proof. Device: reveal.
  The product screenshot opens with a clip-path wipe while the image settles from a slight zoom.
  The extension window follows from the side. Masked grid behind, the page's only pattern.
*/

const [web, extension] = products

export default function Products() {
  const ref = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const main = root.querySelector('[data-reveal="main"]')
        const side = root.querySelector('[data-reveal="side"]')
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: main, start: 'top 88%', end: 'top 30%', scrub: 0.6 },
        })
        tl.fromTo(main, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1 })
          .fromTo(main?.querySelector('img') ?? [], { scale: 1.18 }, { scale: 1, duration: 1.2 }, 0)
          .fromTo(side, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6 }, 0.65)

        gsap.from(root.querySelectorAll('[data-in]'), {
          autoAlpha: 0,
          y: 14,
          duration: 0.62,
          ease: 'power3.out',
          stagger: 0.06,
          scrollTrigger: { trigger: root, start: 'top 65%', once: true },
        })
      })
    },
    { scope: ref },
  )

  const github = web.actions.find((a) => a.action === 'Github')

  return (
    <section ref={ref} id="product" aria-labelledby="product-title" className="wrap relative z-10 py-[var(--section)]">
      <div className="masked-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />

      <div className="grid gap-14 1000:grid-cols-12 1000:items-center">
        <div className="1000:col-span-5">
          <p data-in className="font-medium text-accent-ink">
            My own product
          </p>
          <h2 data-in id="product-title" className="display mt-4 text-[clamp(3rem,6.4vw,6rem)]">
            CoverAI
          </h2>
          <p data-in className="mt-6 max-w-[40ch] text-lg leading-relaxed text-ink-soft">
            Upload your profile once, paste a job description, and get a cover letter written for that role. The
            Chrome extension reads the job page for you and answers the custom questions too.
          </p>
          <div data-in className="mt-9 flex flex-wrap items-center gap-3">
            <Magnetic>
              <a href={web.actions[0].link} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                Open CoverAI
              </a>
            </Magnetic>
            <a href={extension.actions[0].link} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              Get the extension
            </a>
          </div>
          {github && (
            <a data-in href={github.link} target="_blank" rel="noopener noreferrer" className="link-line mt-6 inline-block text-ink-soft">
              Source on GitHub
            </a>
          )}
        </div>

        <div className="relative pb-[12%] 1000:col-span-7">
          <div
            data-reveal="main"
            className="relative aspect-[2286/1362] overflow-hidden rounded-[8px] shadow-[0_30px_60px_-30px_rgba(40,20,70,0.45)]"
          >
            <Image src={web.image} alt="CoverAI web app" fill sizes="(min-width: 1000px) 55vw, 90vw" className="object-cover object-top" />
          </div>
          <div
            data-reveal="side"
            className="absolute bottom-0 right-[-2%] aspect-[440/280] w-[42%] overflow-hidden rounded-[8px] shadow-[0_24px_48px_-20px_rgba(40,20,70,0.5)] ring-1 ring-line"
          >
            <Image src={extension.image} alt="CoverAI Chrome extension" fill sizes="(min-width: 1000px) 24vw, 40vw" className="object-cover" />
          </div>
        </div>
      </div>
    </section>
  )
}
