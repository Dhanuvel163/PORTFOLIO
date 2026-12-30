'use client'
import Image from 'next/image'
import type { CSSProperties } from 'react'
import { scrollToTarget } from '@/lib/lenis'
import projects from '../projects/data.json'
import play from '../products/logos/google-play.svg'

/*
  A small piece of product UI beside each About fact, in the patterns apps use for the same job:
  a fanned stack of project screens with a count, mini cards for its platforms, and an availability status.
  The fan is decorative, since its fact's own words say the same. The cards link to Nami's two homes
  and the status to Contact. The styles live in globals.css (.fact-*).
*/

// Four of the fifteen, picked so their colours tell them apart at this size.
const FAN = ['Riskcovry', 'Incubr', 'Umwelt AI', 'Sphelical'].flatMap((title) => projects.filter((p) => p.title === title))

export function ProjectFan() {
  return (
    <span className="fact-fan" aria-hidden="true">
      {FAN.map((p, i) => (
        <span key={p.title} className="fact-fan-card" style={{ '--i': i } as CSSProperties}>
          <Image src={p.image} alt="" fill sizes="64px" className="object-cover object-left-top" />
        </span>
      ))}
      <span className="fact-fan-more" style={{ '--i': FAN.length } as CSSProperties}>
        +{projects.length - FAN.length}
      </span>
    </span>
  )
}

// Nami's two homes, where the Products section's buttons lead.
const WEB = 'https://nami.lt/'
const WEB_SHOT = '/images/products/nami_web.jpg'
const STORE = 'https://play.google.com/store/apps/details?id=com.dhanuram99.nami'

function Out() {
  return (
    <svg className="fact-badge-go" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 11l6-6M6 5h5v5" />
    </svg>
  )
}

// Each shows its platform's name; its name for a screen reader also says where it leads.
export function PlatformBadges() {
  return (
    <span className="fact-badges">
      <a href={WEB} target="_blank" rel="noopener noreferrer" className="fact-badge">
        <span className="fact-badge-art fact-badge-window">
          <span className="fact-badge-bar">
            <i />
            <i />
            <i />
          </span>
          <span className="fact-badge-shot">
            <Image src={WEB_SHOT} alt="" fill sizes="40px" className="object-cover object-left-top" />
          </span>
        </span>
        Web app
        <span className="sr-only">, {new URL(WEB).host} (opens in a new tab)</span>
        <Out />
      </a>
      <a href={STORE} target="_blank" rel="noopener noreferrer" className="fact-badge">
        <span className="fact-badge-art">
          <Image src={play} alt="" className="fact-badge-logo" />
        </span>
        Android app
        <span className="sr-only">, on Google Play (opens in a new tab)</span>
        <Out />
      </a>
    </span>
  )
}

// Its name keeps the words it shows, then says where it goes.
export function StatusPill() {
  return (
    <a
      href="#contact"
      data-status
      className="fact-status"
      aria-label="Available for work: go to Contact"
      onClick={(e) => {
        e.preventDefault()
        scrollToTarget('#contact')
      }}
    >
      <span className="fact-status-dot" />
      <span className="fact-status-label">
        <span data-roll>Available</span>
        <span data-roll aria-hidden="true">
          Contact
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </span>
      </span>
    </a>
  )
}
