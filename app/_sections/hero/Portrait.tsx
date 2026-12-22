import { getImageProps } from 'next/image'

// Where the portrait shows: wide screens where the stack stands on the right (StackScene's desktop pose).
const SHOWN = '(min-width: 1000px) and (min-aspect-ratio: 9/10)'

// 1x1 transparent GIF: what the <img> holds where the portrait is hidden, so phones download nothing.
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

const { srcSet, sizes } = getImageProps({
  src: '/images/dhanavel-portrait.webp',
  alt: '',
  fill: true,
  sizes: '28vw',
}).props

/*
  The person behind the name, in the open space above it and left of the stack.
  A cut-out standing on the hero's own dark ground, no frame or card: the shoulders fade out just
  above the name. On load it rises out of that fade, like the name's own lines rise from their masks,
  and as the hero scrolls away it sinks back into it (both in Hero.tsx).
  Shown only where the stack stands on the right and only when the space above the name is tall
  enough, so it never meets the name or the stack.
*/
export default function Portrait() {
  return (
    // The region takes the free space above the name. Its height comes from flex growth, which a height
    // query can't read, so the size container is an absolute layer filling it.
    <div className="relative hidden min-h-0 flex-1 [@media(min-width:1000px)_and_(min-aspect-ratio:9/10)]:block">
      <div className="absolute inset-0 [container-type:size]">
        {/* The stage stays put and carries the fade, so the photo moving through it dissolves into the
            dark on the way down and comes out of it on the way up: no hard edge at any point. */}
        <div
          data-intro
          className="absolute bottom-0 left-0 hidden aspect-[1093/1106] overflow-hidden h-[min(calc(100cqh-1.5rem),28vw,40rem)] [mask-image:linear-gradient(#000_46%,rgba(0,0,0,0.55)_68%,rgba(0,0,0,0.18)_84%,transparent_97%)] [@container_(min-height:240px)]:block"
        >
          <div data-portrait-sink className="relative h-full w-full">
            <div data-portrait className="relative h-full w-full">
              {/* A <picture> rather than next/image: React preloads every eager <img> with a Link header
                  that Chrome fetches at the largest width, on phones too. Inside <picture> it doesn't, and
                  the source's media query means only screens that show the portrait download it. */}
              <picture>
                <source media={SHOWN} srcSet={srcSet} sizes={sizes} />
                <img
                  src={BLANK}
                  alt="Portrait of Dhanavel R"
                  fetchPriority="high"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-contain object-bottom"
                />
              </picture>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
