'use client'
import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { EMAIL } from '@/lib/contact'
import { GmailLogo, OutlookLogo } from './MailLogos'

export { EMAIL }

type Trigger = {
  href: string
  'aria-expanded': boolean
  'aria-controls': string
  onClick: (e: MouseEvent<HTMLAnchorElement>) => void
}

const Icon = ({ d, className }: { d: string; className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
)
const ARROW = 'M5 11L11 5M6.5 5H11v4.5'
const ENVELOPE = 'M2 3.5h12v9H2zM2.5 4l5.5 4.5L13.5 4'
const COPY = 'M6 6h7v7H6zM10 6V3H3v7h3'
const CHECK = 'M3.5 8.5l3 3L12.5 5'

const NEW_TAB = <span className="sr-only"> (opens in a new tab)</span>
const ITEMS = '.email-menu li > a, .email-menu li > button'

/*
  The ways to write to me, offered when an email link is clicked. A mailto link alone does nothing on a
  computer with no mail app set up, and many people write from Gmail or Outlook in the browser: those two open
  in a new tab with a message to me already started: the subject and a short opening the trigger's section
  passes in. "Mail app" is the mailto link, with the same subject and opening, and it comes first on phones,
  which all have one. The trigger stays that mailto link, so without JavaScript it still works as one.

  It unfolds from its trigger and its rows follow one after another; a highlight slides to the row under the
  pointer or the keyboard (arrow keys move through the rows), and that row's tile lights up and tilts: violet
  behind an icon, white behind a Gmail or Outlook logo, which keeps its own colours.
*/
export default function EmailMenu({
  subject,
  body,
  showAddress = true,
  className = '',
  children,
}: {
  subject: string
  body: string
  showAddress?: boolean
  className?: string
  children: (trigger: Trigger) => ReactNode
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const highlight = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  // Closed, it waits above its trigger: a hidden box still counts toward the page's height, and one hanging
  // below the last link on the page would make the page longer.
  const [above, setAbove] = useState(true)
  const [copied, setCopied] = useState(false)
  // Closed and done closing, the menu sleeps: the browser skips its contents entirely (content-visibility), so
  // they cost nothing when the page's colours drift and every element on it is restyled. Hidden already, it looks
  // the same either way. It wakes when it opens, before anything in it is measured.
  const [asleep, setAsleep] = useState(true)

  // Closing hides whatever had focus inside the menu, so focus goes back to the trigger rather than the page.
  const shut = () => {
    if (panel.current?.contains(document.activeElement)) root.current?.querySelector<HTMLElement>('[aria-controls]')?.focus()
    setOpen(false)
  }

  // Closes on a press outside, on Escape and when focus moves out of it. Arrow keys move through the rows.
  useEffect(() => {
    const el = root.current
    const hl = highlight.current
    if (!open || !el) return
    const onPress = (e: PointerEvent) => {
      if (!el.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        el.querySelector<HTMLElement>('[aria-controls]')?.focus()
        setOpen(false)
        return
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      // In the order they are shown: phones move the mail app to the top.
      const items = Array.from(el.querySelectorAll<HTMLElement>(ITEMS)).sort(
        (a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top,
      )
      const at = items.indexOf(document.activeElement as HTMLElement)
      const step = e.key === 'ArrowDown' ? 1 : -1
      items[at === -1 ? (step === 1 ? 0 : items.length - 1) : (at + step + items.length) % items.length]?.focus()
    }
    const onFocusOut = (e: FocusEvent) => {
      if (e.relatedTarget instanceof Node && !el.contains(e.relatedTarget)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPress)
    document.addEventListener('keydown', onKey)
    el.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('pointerdown', onPress)
      document.removeEventListener('keydown', onKey)
      el.removeEventListener('focusout', onFocusOut)
      if (hl) hl.dataset.on = ''
    }
  }, [open])

  // Back to sleep once the close has played out (the menu's own transitions take 220 ms).
  useEffect(() => {
    if (open) return
    const t = window.setTimeout(() => setAsleep(true), 300)
    return () => window.clearTimeout(t)
  }, [open])

  // "Copied" shows for a moment, then the menu closes.
  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => {
      setCopied(false)
      shut()
    }, 1400)
    return () => window.clearTimeout(t)
  }, [copied])

  const toggle = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    const box = panel.current
    const r = root.current?.getBoundingClientRect()
    if (!open && box && r) {
      // Awake first, so it is measured as it is; the rows' measuring below then gives them their closed styles,
      // which the unfold animates from.
      box.removeAttribute('data-asleep')
      setAsleep(false)
      // Below the trigger when it fits there, otherwise above it.
      const h = box.offsetHeight + 16
      const up = window.innerHeight - r.bottom < h && r.top > h
      // The closed state depends on the side, and opening animates from it: move it to this side at once
      // (no transition), or the menu would unfold from the side it last opened on.
      box.setAttribute('data-settling', '')
      box.toggleAttribute('data-above', up)
      void getComputedStyle(box).clipPath
      box.removeAttribute('data-settling')
      setAbove(up)
      // The rows follow the unfold: those nearest the trigger arrive first.
      const blocks = Array.from(box.querySelectorAll<HTMLElement>('[data-stagger]')).sort(
        (a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top,
      )
      blocks.forEach((b, i) => b.style.setProperty('--i', String(up ? blocks.length - 1 - i : i)))
    }
    setOpen(!open)
  }

  // The highlight jumps to the first row it lights, then slides between rows.
  const light = (e: { currentTarget: HTMLElement }) => {
    const hl = highlight.current
    const row = e.currentTarget
    if (!hl) return
    const appearing = hl.dataset.on !== 'true'
    if (appearing) hl.style.transition = 'none'
    hl.style.height = `${row.offsetHeight}px`
    hl.style.transform = `translateY(${row.offsetTop}px)`
    if (appearing) {
      void hl.offsetHeight
      hl.style.transition = ''
    }
    hl.dataset.on = 'true'
  }
  const unlight = () => {
    if (highlight.current) highlight.current.dataset.on = ''
  }

  const copy = () => {
    navigator.clipboard?.writeText(EMAIL).then(
      () => setCopied(true),
      () => {},
    )
  }

  const s = encodeURIComponent(subject)
  const b = encodeURIComponent(body)
  // A mailto link writes its line breaks as CRLF (RFC 6068); Gmail and Outlook on the web keep them as given.
  const mailto = `mailto:${EMAIL}?subject=${s}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`
  const links = [
    {
      label: 'Gmail',
      logo: <GmailLogo className="email-menu-logo" />,
      href: `https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}&su=${s}&body=${b}`,
    },
    {
      label: 'Outlook',
      logo: <OutlookLogo className="email-menu-logo" />,
      href: `https://outlook.live.com/mail/0/deeplink/compose?to=${EMAIL}&subject=${s}&body=${b}`,
    },
  ]

  return (
    <div ref={root} className={`relative ${className}`}>
      {children({ href: mailto, 'aria-expanded': open, 'aria-controls': id, onClick: toggle })}
      <div ref={panel} id={id} data-open={open || undefined} data-above={above || undefined} data-asleep={(asleep && !open) || undefined} data-lens-off className="email-menu">
        <div data-stagger className="email-menu-head">
          <p className="display-narrow text-[1.125rem] leading-none">
            Say hello
            <span className="email-menu-caret" aria-hidden="true" />
          </p>
          {/* For the mouse; the keyboard has Escape. */}
          <button type="button" tabIndex={-1} onClick={shut} aria-label="Close" className="email-menu-esc">
            esc
          </button>
          {showAddress && <p className="email-menu-address">{EMAIL}</p>}
        </div>
        <div
          className="relative"
          onPointerLeave={unlight}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && unlight()}
        >
          <span ref={highlight} className="email-menu-highlight" aria-hidden="true" />
          <ul aria-label="Ways to email me">
            {links.map((l) => (
              <li key={l.label} data-stagger>
                <a href={l.href} target="_blank" rel="noopener noreferrer" onClick={shut} onPointerEnter={light} onFocus={light}>
                  <span className="email-menu-tile" data-logo>
                    {l.logo}
                  </span>
                  <span className="flex-1">
                    {l.label}
                    {NEW_TAB}
                  </span>
                  <Icon d={ARROW} className="email-menu-arrow" />
                </a>
              </li>
            ))}
            <li data-stagger data-mail-app>
              <a href={mailto} onClick={shut} onPointerEnter={light} onFocus={light}>
                <span className="email-menu-tile">
                  <Icon d={ENVELOPE} />
                </span>
                <span className="flex-1">Mail app</span>
              </a>
            </li>
            <li data-stagger>
              <button type="button" onClick={copy} data-copied={copied || undefined} onPointerEnter={light} onFocus={light}>
                <span className="email-menu-tile">
                  <Icon d={COPY} className="email-menu-copy" />
                  <Icon d={CHECK} className="email-menu-check" />
                </span>
                <span className="email-menu-roll flex-1">
                  <span>Copy address</span>
                  <span aria-hidden="true">Copied</span>
                </span>
              </button>
            </li>
          </ul>
        </div>
      </div>
      <span role="status" className="sr-only">
        {copied ? 'Email address copied' : ''}
      </span>
    </div>
  )
}
