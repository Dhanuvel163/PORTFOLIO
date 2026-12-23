import Image from 'next/image'

/*
  Small pieces of real UI set into the About statement, one before each word that names a layer of the
  stack: a screen for interfaces, a response for APIs, a line chart for data, a reply being typed for AI.
  Sized in em, so they scale with the type, and drawn in currentColor, so they take the accent with their
  word. Decorative: the sentence reads the same without them. About animates the parts marked
  data-token-part as each word is read; the styles live in globals.css (.token).
*/

export function ScreenToken() {
  return (
    <span data-token="screen" className="token token-screen" aria-hidden="true">
      <span className="token-chrome">
        <span />
        <span />
        <span />
      </span>
      <span data-token-part className="token-shot">
        <Image src="/images/projects/extramileplay.png" alt="" fill sizes="96px" className="object-cover object-left-top" />
      </span>
    </span>
  )
}

export function ResponseToken() {
  return (
    <span data-token="response" className="token token-response" aria-hidden="true">
      <span className="token-in">
        <span className="token-dot" />
        <span data-token-part className="token-code">
          200<span> OK</span>
        </span>
      </span>
    </span>
  )
}

// A line rising to its latest value, drawn in the chart's own units (82 by 51, the shape of the token's inner box).
// The area under it fades downwards and out at both ends.
const LINE = 'M4 38C7.3 36.7 18 30.8 24 30C30 29.2 34.3 34.7 40 33C45.7 31.3 52 24 58 20C64 16 73 10.8 76 9'

export function ChartToken() {
  return (
    <span data-token="chart" className="token token-chart" aria-hidden="true">
      <svg data-token-part className="token-spark" viewBox="0 0 82 51" fill="none">
        <defs>
          <linearGradient id="token-spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.3" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          {/* The area also fades out at both ends, so it has no hard side edges, only the line does. */}
          <linearGradient id="token-spark-ends" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.2" stopColor="#fff" />
            <stop offset="0.8" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="token-spark-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="82" height="51">
            <rect x="4" y="0" width="72" height="51" fill="url(#token-spark-ends)" />
          </mask>
        </defs>
        <path d={`${LINE}L76 51L4 51Z`} fill="url(#token-spark-fill)" mask="url(#token-spark-mask)" />
        <path className="token-spark-line" d={LINE} stroke="currentColor" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <circle cx="76" cy="9" r="5" fill="currentColor" opacity="0.2" />
        <circle cx="76" cy="9" r="2.4" fill="currentColor" />
      </svg>
    </span>
  )
}

export function TypingToken() {
  return (
    <span data-token="typing" className="token token-typing" aria-hidden="true">
      <span className="token-in">
        <span />
        <span />
        <span />
      </span>
    </span>
  )
}
