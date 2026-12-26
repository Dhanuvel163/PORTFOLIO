/*
  State shared between the scroll timeline and the three.js stack.
  ScrollTriggers write progress values here, the scene reads them every frame
  and works out where the stack should be. Plain mutable object, no React state,
  so scrolling never causes a re-render.
*/

export const LAYERS = ['Interface', 'Intelligence', 'Services', 'Data', 'Infrastructure'] as const

export type StackProgress = {
  /** hero leaving, about arriving */
  about: number
  /** skills section arriving */
  skillsIn: number
  /** pinned skills progress, 0 to 1 */
  skills: number
  /** skills leaving, work arriving */
  skillsOut: number
  /** contact arriving */
  contact: number
  /** the footer's links arriving under the Contact act: share of a screen's height scrolled past their top
   *  entering, 0 up to about 0.8 */
  contactOut: number
}

export const stack = {
  progress: { about: 0, skillsIn: 0, skills: 0, skillsOut: 0, contact: 0, contactOut: 0 } as StackProgress,
  /** pointer position, -1 to 1 on both axes */
  pointer: { x: 0, y: 0 },
  reduced: false,
  /** Layer (index into LAYERS) named by the About statement word being read; -1 before the first. */
  aboutLayer: -1,
  /** The Contact email is pointed at or has focus: the laptop's send key lights. */
  mailHover: false,
}

/** Share of the pinned skills span used to open the stack before layers start cycling. */
export const SKILLS_OPEN_END = 0.16
/** Share of the pinned skills span where the last layer has finished its turn. */
export const SKILLS_CYCLE_END = 0.94

/** Continuous layer index during the skills act: -0.5 before the first layer, 4.5 after the last. */
export function activeLayerFloat(p: number) {
  const t = (p - SKILLS_OPEN_END) / (SKILLS_CYCLE_END - SKILLS_OPEN_END)
  return t * LAYERS.length - 0.5
}

export function activeLayerIndex(p: number) {
  if (p < SKILLS_OPEN_END) return -1
  return Math.max(0, Math.min(LAYERS.length - 1, Math.round(activeLayerFloat(p))))
}

/*
  Where the stack sits in each act, shared by the scene (which renders it) and About (which lights the facts
  as it passes behind them). fx and fy place its middle as fractions of the visible half width and half
  height from the centre of the screen, up being positive: on screen that is (1 + fx) / 2 of the width
  across and (1 - fy) / 2 of the height down. `laptop` is the close once the stack has folded into one in
  Contact: turned less and tipped back less than the stack, so the open screen faces the reader.
*/
export type Pose = {
  fx: number
  fy: number
  scale: number
  rotY: number
  tiltX: number
  /** 0 compact, 1 fully open */
  explode: number
  /** idle sway amount */
  sway: number
}

/** Narrow or tall screens get the phone poses. */
export const isStackMobile = (w: number, h: number) => w < 800 || w / h < 0.9
/** The other screens, as a media query: keep it the same rule as isStackMobile. */
export const STACK_WIDE_QUERY = '(min-width: 800px) and (min-aspect-ratio: 9/10)'

export function stackPoses(mobile: boolean, fit: number): Record<'hero' | 'about' | 'skills' | 'contact' | 'laptop', Pose> {
  if (mobile) {
    return {
      hero: { fx: 0, fy: 0.3, scale: fit, rotY: 0.62, tiltX: 0.55, explode: 0, sway: 1 },
      about: { fx: 0.2, fy: 1.9, scale: fit * 0.8, rotY: 1.9, tiltX: 0.3, explode: 0.3, sway: 0 },
      skills: { fx: 0, fy: 0.5, scale: fit * 0.8, rotY: 0.78, tiltX: 0.45, explode: 0, sway: 0 },
      contact: { fx: 0, fy: 0.5, scale: fit * 0.8, rotY: 0.62, tiltX: 0.55, explode: 0, sway: 1 },
      laptop: { fx: 0, fy: 0.68, scale: fit * 0.74, rotY: 0.36, tiltX: 0.3, explode: 0, sway: 0.6 },
    }
  }
  return {
    hero: { fx: 0.5, fy: 0.18, scale: 1, rotY: 0.62, tiltX: 0.5, explode: 0, sway: 1 },
    about: { fx: 0.62, fy: 0.26, scale: 0.72, rotY: 2.1, tiltX: 0.5, explode: 0.22, sway: 0.4 },
    skills: { fx: -0.3, fy: -0.04, scale: 0.94, rotY: 0.78, tiltX: 0.42, explode: 0, sway: 0 },
    contact: { fx: 0.52, fy: -0.06, scale: 1.05, rotY: 0.62, tiltX: 0.5, explode: 0, sway: 1 },
    laptop: { fx: 0.5, fy: -0.02, scale: 1.18, rotY: 0.42, tiltX: 0.3, explode: 0, sway: 0.6 },
  }
}
