export default function Footer() {
  return (
    <footer className="wrap relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-line py-8 text-sm text-ink-soft">
      <p>© {new Date().getFullYear()} Dhanavel R</p>
      <p>Built with Next.js, GSAP and three.js</p>
    </footer>
  )
}
