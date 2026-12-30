import type { Metadata } from 'next'
import projects from '../_sections/projects/data.json'
import ProjectIndex from './ProjectIndex'
import { OG_IMAGE } from '../app_ld'

const TITLE = 'All projects | Dhanavel R'
const DESCRIPTION = 'Every project by Dhanavel R, full stack developer: enterprise SaaS, mobile apps, AI products and landing pages.'

// Its own canonical and share card: without them the page inherits the home page's, and a shared link says "home".
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/projects' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/projects', siteName: 'Dhanavel R', images: [OG_IMAGE], locale: 'en_US', type: 'website' },
  twitter: { card: 'summary', title: TITLE, description: DESCRIPTION, images: [OG_IMAGE.url] },
}

export default function ProjectsPage() {
  return (
    <div className="wrap relative z-10 pb-[var(--section)] pt-[clamp(8rem,20vh,12rem)]">
      <ProjectIndex projects={projects} />
    </div>
  )
}
