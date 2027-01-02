import './globals.css'
import type { Metadata } from 'next'
import { Archivo, Geist, Geist_Mono } from 'next/font/google'
import Header from '@/components/site/Header'
import Footer from '@/components/site/Footer'
import SmoothScroll from '@/components/site/SmoothScroll'
import { OG_IMAGE, structuredData } from './app_ld'
import projects from './_sections/projects/data.json'

const display = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-display', display: 'swap' })
const body = Geist({ subsets: ['latin'], variable: '--font-body', display: 'swap' })
// Only the hero's x-ray lens uses it, on wide screens with a mouse: not preloaded, so it is fetched the
// first time the lens opens and never on phones.
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap', preload: false })

// Search results show about 155 characters, so the description says it all within them.
const DESCRIPTION =
  'Dhanavel R, full stack developer. I design and build web, mobile and AI products, from the database up: React, Next.js, Node.js and React Native.'

export const metadata: Metadata = {
  // Lets every page give its canonical and share links as paths.
  metadataBase: new URL('https://www.dhanavel.com'),
  title: 'Dhanavel R | Full Stack Developer',
  description: DESCRIPTION,
  keywords: 'portfolio, full stack developer, software development engineer, javascript, reactjs, nodejs, angular, nextjs, react native',
  alternates: { canonical: '/' },
  verification: {
    google: 'Fe573o-6CZB5cE_hgGMcTZBft2Cfo0NAf9PQkR_PPVM',
  },
  openGraph: {
    title: 'Dhanavel R | Full Stack Developer',
    description: DESCRIPTION,
    url: '/',
    siteName: 'Dhanavel R',
    images: [OG_IMAGE],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Dhanavel R | Full Stack Developer',
    description: DESCRIPTION,
    images: [OG_IMAGE.url],
  },
}

export default function RootLayout({  
  children
}: {
  children: React.ReactNode
}) {
  return (
    // The inline script below adds a "js" class before hydration, so the class attribute is expected to differ.
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        {/* Lets CSS hide text that is about to animate in, only when scripts run. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="font-sans">
        {/* In the page's own HTML, not added by a script later, so every crawler reads it. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-violet focus:px-4 focus:py-2 focus:text-paper">
          Skip to content
        </a>
        <SmoothScroll/>
        <Header/>
        <main id="main" className="relative">
          {children}
        </main>
        {/* The footer's link to the archive gives its count; read here, on the server, so the list itself stays out
            of every page's script. */}
        <Footer projectCount={projects.length} builtYear={new Date().getFullYear()} />
        <div className="grain" aria-hidden="true"/>
      </body>
    </html>
  )
}