import { useId } from 'react'

/*
  The real Gmail and Outlook logos, for the email menu. Both are the companies' own artwork as published on
  Wikimedia Commons (public domain there, still trademarks of Google and Microsoft), drawn unchanged: Gmail's
  2020 icon, and Outlook's icon from Microsoft's October 2025 redesign, its numbers rounded to three decimals
  (at the size used here it draws the same as the original).
*/

export function GmailLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="52 42 88 66" aria-hidden="true" className={className}>
      <path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6" />
      <path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15" />
      <path fill="#fbbc04" d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2" />
      <path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92" />
      <path fill="#c5221f" d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2" />
    </svg>
  )
}

// Several of these are drawn twice, under a second gradient.
const OUTLOOK_SHAPES = [
  'M463.984 140.145L119.637 358.414L90.023 311.695L90.023 271.438C90.023 256.781 97.445 243.121 109.742 235.145L309.91 105.258C340.406 85.469 379.688 85.465 410.188 105.25Z',
  'M407.102 103.34C408.137 103.953 409.164 104.594 410.184 105.254L566.398 206.586L179.062 452.105L119.625 358.336L403.895 177.801C430.82 160.699 432 122.23 407.102 103.34Z',
  'M333.602 498.988L179.066 452.109L507.629 243.836C535.301 226.297 535.23 185.898 507.496 168.457L506.016 167.527L510.277 170.176L610.273 235.043C622.574 243.02 629.996 256.684 629.996 271.344L629.996 310.305Z',
  'M410.188 105.25C379.688 85.465 340.406 85.469 309.906 105.258L109.742 235.145C97.445 243.121 90.023 256.781 90.023 271.438L90.023 273.406C90.508 288.121 98.25 301.68 110.758 309.566L359.645 466.477L609.16 309.805C622.121 301.668 629.984 287.441 629.984 272.141L629.984 310.309L629.992 271.344C629.992 256.684 622.566 243.023 610.27 235.043Z',
  'M315.77 630.051L536.219 630.051C587.996 630.051 629.969 588.078 629.969 536.301L629.969 272.141C629.969 287.441 622.105 301.668 609.148 309.805L281.242 515.695C263.555 526.805 252.82 546.223 252.82 567.109C252.824 601.871 281.004 630.051 315.77 630.051Z',
  'M405.402 630.035L183.738 630.035C131.961 630.035 89.988 588.062 89.988 536.285L89.988 271.945C89.988 287.219 97.824 301.422 110.742 309.566L438.324 516.086C456.258 527.391 467.133 547.113 467.133 568.312C467.129 602.402 439.492 630.035 405.402 630.035Z',
  'M108.75 345L251.25 345C278.176 345 300 366.824 300 393.75L300 536.25C300 563.176 278.176 585 251.25 585L108.75 585C81.824 585 60 563.176 60 536.25L60 393.75C60 366.824 81.824 345 108.75 345Z',
  'M179.387 534C159.539 534 143.25 527.789 130.512 515.375C117.773 502.961 111.402 486.758 111.402 466.77C111.402 445.66 117.867 428.59 130.797 415.551C143.73 402.516 160.66 396 181.594 396C201.375 396 217.473 402.238 229.891 414.715C242.375 427.191 248.617 443.645 248.617 464.066C248.617 485.051 242.148 501.965 229.219 514.816C216.352 527.605 199.742 534 179.387 534ZM179.961 507.648C190.777 507.648 199.484 503.953 206.078 496.566C212.672 489.18 215.969 478.902 215.969 465.742C215.969 452.023 212.766 441.348 206.367 433.711C199.965 426.074 191.418 422.258 180.73 422.258C169.719 422.258 160.852 426.199 154.133 434.082C147.41 441.906 144.051 452.273 144.051 465.184C144.051 478.285 147.41 488.652 154.133 496.285C160.852 503.859 169.461 507.648 179.961 507.648Z',
  'M179.332 535.848C159.562 535.848 143.332 529.473 130.641 516.719C117.953 503.965 111.605 487.32 111.605 466.789C111.605 445.105 118.047 427.57 130.93 414.18C143.812 400.785 160.68 394.09 181.531 394.09C201.234 394.09 217.273 400.5 229.645 413.316C242.082 426.137 248.297 443.035 248.297 464.016C248.297 485.566 241.855 502.945 228.977 516.145C216.156 529.281 199.609 535.848 179.332 535.848ZM179.902 508.781C190.68 508.781 199.355 504.984 205.922 497.398C212.492 489.809 215.773 479.254 215.773 465.734C215.773 451.641 212.586 440.676 206.211 432.832C199.832 424.988 191.32 421.066 180.672 421.066C169.699 421.066 160.867 425.113 154.172 433.215C147.477 441.246 144.129 451.898 144.129 465.16C144.129 478.617 147.477 489.266 154.172 497.109C160.867 504.891 169.445 508.781 179.902 508.781Z',
]

export function OutlookLogo({ className }: { className?: string }) {
  // Its gradients are found by id, and the menu is on the page twice: each copy names its own.
  const uid = `ol${useId().replace(/\W/g, '')}`
  const id = (n: number) => `${uid}-${n}`
  const fill = (n: number) => `url(#${uid}-${n})`
  return (
    <svg viewBox="60 90.4 570.02 539.67" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={id(0)} gradientUnits="userSpaceOnUse" x1="149.84" y1="335.47" x2="463.98" y2="140.62">
          <stop stopColor="#20a7fa" />
          <stop offset=".4" stopColor="#3bd5ff" />
          <stop offset="1" stopColor="#c4b0ff" />
        </linearGradient>
        <linearGradient id={id(1)} gradientUnits="userSpaceOnUse" x1="257.96" y1="401.92" x2="432.84" y2="121.89">
          <stop stopColor="#165ad9" />
          <stop offset=".5008" stopColor="#1880e5" />
          <stop offset="1" stopColor="#8587ff" />
        </linearGradient>
        <linearGradient id={id(2)} gradientUnits="userSpaceOnUse" x1="385.51" y1="405.73" x2="191.34" y2="247.52">
          <stop offset=".2369" stopColor="#448aff" stopOpacity="0" />
          <stop offset=".7921" stopColor="#0032b1" stopOpacity=".2" />
        </linearGradient>
        <linearGradient id={id(3)} gradientUnits="userSpaceOnUse" x1="360.8" y1="466.65" x2="667.65" y2="270.27">
          <stop stopColor="#1a43a6" />
          <stop offset=".4923" stopColor="#2052cb" />
          <stop offset="1" stopColor="#5f20cb" />
        </linearGradient>
        <linearGradient id={id(4)} gradientUnits="userSpaceOnUse" x1="447.42" y1="454.91" x2="260.96" y2="293.56">
          <stop stopColor="#0045b9" stopOpacity="0" />
          <stop offset=".6699" stopColor="#0d1f69" stopOpacity=".2" />
        </linearGradient>
        <radialGradient id={id(5)} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="matrix(0 -405.041 438.393 0 360.027 102.268)">
          <stop offset=".5682" stopColor="#275ff0" stopOpacity="0" />
          <stop offset=".9924" stopColor="#002177" />
        </radialGradient>
        <linearGradient id={id(6)} gradientUnits="userSpaceOnUse" x1="629.97" y1="449.15" x2="357.78" y2="449.15">
          <stop stopColor="#4dc4ff" />
          <stop offset=".1961" stopColor="#0fafff" />
        </linearGradient>
        <radialGradient id={id(7)} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="matrix(122.74 -122.74 122.74 122.74 421.392 568.676)">
          <stop offset=".2595" stopColor="#0060d1" stopOpacity=".4" />
          <stop offset=".9082" stopColor="#0383f1" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id(8)} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="matrix(357.407 -468.446 423.595 323.187 159.471 697.08)">
          <stop offset=".7323" stopColor="#f4a7f7" stopOpacity="0" />
          <stop offset="1" stopColor="#f4a7f7" stopOpacity=".502" />
        </radialGradient>
        <radialGradient id={id(9)} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="matrix(-170.861 259.725 -674.018 -443.404 278.562 412.979)">
          <stop stopColor="#49deff" />
          <stop offset=".7243" stopColor="#29c3ff" />
        </radialGradient>
        <linearGradient id={id(10)} gradientUnits="userSpaceOnUse" x1="51.86" y1="568.08" x2="313.94" y2="567.9">
          <stop offset=".2059" stopColor="#6ce0ff" />
          <stop offset=".535" stopColor="#50d5ff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id(11)} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="matrix(215.767 230.769 -230.769 215.767 59.144 354.231)">
          <stop offset=".0389" stopColor="#0091ff" />
          <stop offset=".9191" stopColor="#183dad" />
        </radialGradient>
        <radialGradient id={id(12)} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="matrix(0 168 -193.782 0 180 491.159)">
          <stop offset=".5578" stopColor="#0fa5f7" stopOpacity="0" />
          <stop offset="1" stopColor="#74c6ff" stopOpacity=".502" />
        </radialGradient>
      </defs>
      <path fill={fill(0)} d={OUTLOOK_SHAPES[0]} />
      <path fill={fill(1)} d={OUTLOOK_SHAPES[1]} />
      <path fill={fill(2)} d={OUTLOOK_SHAPES[1]} />
      <path fill={fill(3)} d={OUTLOOK_SHAPES[2]} />
      <path fill={fill(4)} d={OUTLOOK_SHAPES[2]} />
      <path fill={fill(5)} d={OUTLOOK_SHAPES[3]} />
      <path fill={fill(6)} d={OUTLOOK_SHAPES[4]} />
      <path fill={fill(7)} d={OUTLOOK_SHAPES[4]} />
      <path fill={fill(8)} d={OUTLOOK_SHAPES[4]} />
      <path fill={fill(9)} d={OUTLOOK_SHAPES[5]} />
      <path fill={fill(10)} d={OUTLOOK_SHAPES[5]} />
      <path fill={fill(11)} d={OUTLOOK_SHAPES[6]} />
      <path fill={fill(12)} d={OUTLOOK_SHAPES[6]} />
      <path fill="#fff" d={OUTLOOK_SHAPES[7]} />
      <path fill="#fff" d={OUTLOOK_SHAPES[8]} />
    </svg>
  )
}
