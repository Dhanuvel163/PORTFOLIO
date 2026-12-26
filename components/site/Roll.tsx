import type { CSSProperties } from 'react'

// A link's words, drawn twice so that under a mouse they roll over to the copy, one letter after another, through
// soft edges (globals.css, .foot-roll): the footer's links and the Contact act's button. Assistive tech reads them
// once, from the copy that is not drawn.
export default function Roll({ text }: { text: string }) {
  return (
    <>
      <span aria-hidden="true" className="foot-roll">
        {Array.from(text, (letter, i) => {
          const shown = letter === ' ' ? '\u00a0' : letter
          return (
            <span key={i} style={{ '--i': i } as CSSProperties}>
              <span>{shown}</span>
              <span>{shown}</span>
            </span>
          )
        })}
      </span>
      <span className="sr-only">{text}</span>
    </>
  )
}
