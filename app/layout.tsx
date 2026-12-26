import './globals.css'
import type { Metadata } from 'next'
import { Archivo, Geist, Geist_Mono } from 'next/font/google'
import Header from '@/components/site/Header'
import Footer from '@/components/site/Footer'
import SmoothScroll from '@/components/site/SmoothScroll'
import Script from "next/script";
import { jsonLd, appsJsonLd, faqJsonLd, productJsonLd } from './app_ld'
import projects from './_sections/projects/data.json'

const display = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-display', display: 'swap' })
const body = Geist({ subsets: ['latin'], variable: '--font-body', display: 'swap' })
// Only the hero's x-ray lens uses it, on wide screens with a mouse: not preloaded, so it is fetched the
// first time the lens opens and never on phones.
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap', preload: false })

export const metadata: Metadata = {
  title: "Dhanavel | Full Stack Developer",
  description: "Good day! I'm Dhanavel, a Full Stack Developer who is passionate, creative, and driven to produce outstanding digital experiences. I have developed my knowledge of front-end and back-end technologies via my experience in the field of web development, enabling me to create seamless, user-friendly, and cutting-edge apps.",
  keywords: "portfolio, full stack developer, software development engineer, javascript, reactjs, nodejs, angular, nextjs, react native",
  verification: {
    google: "Fe573o-6CZB5cE_hgGMcTZBft2Cfo0NAf9PQkR_PPVM",
  },
  openGraph: {
    title: "Dhanavel | Full Stack Developer",
    description: "Good day! I'm Dhanavel, a Full Stack Developer who is passionate, creative, and driven to produce outstanding digital experiences. I have developed my knowledge of front-end and back-end technologies via my experience in the field of web development, enabling me to create seamless, user-friendly, and cutting-edge apps.",
    url: "https://www.dhanavel.com",
    siteName: "Dhanavel",
    images: [
      {
        url: "https://www.dhanavel.com/images/dhanavel.jpg",
        width: 739,
        height: 778,
        alt: "Dhanavel",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Dhanavel | Full Stack Developer",
    description: "Good day! I'm Dhanavel, a Full Stack Developer who is passionate, creative, and driven to produce outstanding digital experiences. I have developed my knowledge of front-end and back-end technologies via my experience in the field of web development, enabling me to create seamless, user-friendly, and cutting-edge apps.",
    images: ["https://www.dhanavel.com/images/dhanavel.jpg"],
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
      <Script
        id="json-ld-person"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Script
        id="faq-ld-person"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {
        appsJsonLd.map((app, index) => (
          <Script key={`software-application-ld-person-${index}`}
            id={`software-application-ld-person-${index}`}
            type="application/ld+json"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(app) }}
          />
        ))
      }
      {
        productJsonLd.map((product, index) => (
          <Script key={`product-ld-person-${index}`}
            id={`product-ld-person-${index}`}
            type="application/ld+json"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(product) }}
          />
        ))
      }
      <body className="font-sans">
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
        <Footer projectCount={projects.length}/>
        <div className="grain" aria-hidden="true"/>
      </body>
    </html>
  )
}