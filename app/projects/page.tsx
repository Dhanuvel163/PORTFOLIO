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
      <ProjectIndex projects={projects} />
    </div>
  )
}
