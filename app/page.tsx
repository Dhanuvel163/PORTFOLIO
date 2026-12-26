import Hero from './_sections/hero/Hero'
import About from './_sections/about/about'
import Skills from './_sections/skills/Skills'
import Work from './_sections/work/Work'
import Products from './_sections/products/products'
import SkillsBackdrop from './_sections/skills/SkillsBackdrop'
import SectionBackdrop from '@/components/site/SectionBackdrop'
import StackLayer from '@/components/stack/StackLayer'
import HomeMotion from '@/components/motion/HomeMotion'

/*
  Six acts, one object. See BRIEF.md for the journey, the feeling curve and the device table.
  1 Hero (kinetic) · 2 About (text scrub) · 3 Skills (pin + 3D, the peak)
  4 Work (pan) · 5 Product (reveal) · 6 Contact (flow + magnet), which heads the site's footer (layout.tsx), so
  every page closes on it.
*/
export default function Home() {
  return (
    <>
      {/* The hero's grid. It comes before the stack's canvas, so the stack and the hero are drawn over it. */}
      <div aria-hidden="true" className="dashed-grid pointer-events-none absolute inset-x-0 top-0 h-[100svh]" />
      {/* The About section's crosshatch and the Skills section's grid, which must also come before the canvas. */}
      <SectionBackdrop section="about">
        <div className="about-hatch h-full" />
      </SectionBackdrop>
      <SkillsBackdrop />
      <StackLayer />
      <Hero />
      <About />
      <Skills />
      <Work />
      <Products />
      <HomeMotion />
    </>
  )
}
