import Hero from './_sections/hero/Hero'
import About from './_sections/about/about'
import Skills from './_sections/skills/Skills'
import Work from './_sections/work/Work'
import Products from './_sections/products/products'
import Contact from './_sections/contact/Contact'
import StackLayer from '@/components/stack/StackLayer'
import HomeMotion from '@/components/motion/HomeMotion'

/*
  Six acts, one object. See BRIEF.md for the journey, the feeling curve and the device table.
  1 Hero (kinetic) · 2 About (text scrub) · 3 Skills (pin + 3D, the peak)
  4 Work (pan) · 5 Product (reveal) · 6 Contact (flow + magnet)
*/
export default function Home() {
  return (
    <>
      <StackLayer />
      <Hero />
      <About />
      <Skills />
      <Work />
      <Products />
      <Contact />
      <HomeMotion />
    </>
  )
}
