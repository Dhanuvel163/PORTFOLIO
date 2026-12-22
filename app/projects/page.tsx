import type { Metadata } from 'next'
import projects from '../_sections/projects/data.json'
import ProjectIndex from './ProjectIndex'

export const metadata: Metadata = {
  title: 'All projects | Dhanavel R',
  description: 'Every project by Dhanavel R, full stack developer: enterprise SaaS, mobile apps, AI products and landing pages.',
}

export default function ProjectsPage() {
  return (
    <div className="wrap relative z-10 pb-[var(--section)] pt-[clamp(8rem,20vh,12rem)]">
      <h1 className="display text-[clamp(3rem,10vw,9rem)]">
        All projects <span className="num align-top text-[0.35em] text-accent-ink">{projects.length}</span>
      </h1>
      <p className="mt-6 max-w-[44ch] text-lg text-ink-soft">
        Enterprise platforms, mobile apps, internal tools and landing pages, built for companies and clients.
      </p>
      <ProjectIndex projects={projects} />
    </div>
  )
}
