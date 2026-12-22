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
}

export const stack = {
  progress: { about: 0, skillsIn: 0, skills: 0, skillsOut: 0, contact: 0 } as StackProgress,
  /** pointer position, -1 to 1 on both axes */
  pointer: { x: 0, y: 0 },
  reduced: false,
  /** Layer (index into LAYERS) named by the About statement word being read; -1 before the first. */
  aboutLayer: -1,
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
