import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CONTACT_BODY, CONTACT_SUBJECT, EMAIL } from '@/lib/contact'
import { bodyFont, canvasTexture, displayFont, litMaterial, PALETTE, roundedPlane, SLAB } from './slabs'

/*
  The stack's close: in Contact the stack folds into a thin laptop made of its own slabs. StackScene moves the
  slabs (the lower ones dock into the second, which becomes the base; the top one lands on it as the lid; both
  thin down, tuck their hardware away, and the lid swings open); this file builds the laptop's own parts and
  plays them. All of it stays hidden until then.

  The base becomes one piece of metal: its top turns into a deck in the chassis's own finish, a dark keyboard
  well, speaker perforations and a flush trackpad drawn into it. Real keys rise out of the well in a wave, lit
  from below in violet, their legends glowing.
  The lid gets the logo on its back and a black glass front nearly to its edges, with the camera above the
  screen. The screen powers on with the logo, then shows the email the Contact section starts (address and
  subject already in) and types the body out, each key going down as its letter lands, until the caret waits
  after "What it's about:". A glare crosses the glass as the laptop turns, and the send key and the return
  key light while the page's email is pointed at.
*/

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** Ends a little past 1 and settles back. */
const backOut = (t: number, s = 1.7) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2)
/** A fixed pseudo-random 0 to 1 for each n, so the typing has the same rhythm every time. */
const jitter = (n: number) => {
  const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453
  return v - Math.floor(v)
}

const VIOLET = '#9004ef'
const VIOLET_ON_DARK = '#b47cff'
/** A slab's top and underside, from its middle. The laptop's parts are placed from these faces, in groups that
 *  undo the slabs' thinning, so they keep their own thickness however thin the base and the lid get. */
const TOP = SLAB.h / 2

/* ---------- the screen, in canvas pixels on the lid's underside ---------- */

/** The lid's front: black glass nearly to its edges. The screen sits in it toward the lid's front edge (the
 *  screen's top once open), so the chin by the hinge is the deeper border, as on a laptop. */
const FRONT = { w: 3.14, d: 2.14, r: 0.08 }
const SCREEN = { w: 3.0, d: 1.945, z: 0.0325 }
const SCREEN_PX = { w: 1024, h: Math.round((1024 * SCREEN.d) / SCREEN.w) }
const SPX = SCREEN.w / SCREEN_PX.w
/** The screen's black, a touch lifted where the panel is lit. */
const SCREEN_BLACK = '#08070d'
/** The screen's layers stack outward from the lid's underside, LAYER apart. */
const LAYER = 0.002
/** The camera, centred in the border above the screen. */
const CAM = { z: (SCREEN.z + SCREEN.d / 2 + FRONT.d / 2) / 2, lens: 0.011, ring: 0.018 }

const PAD = 56
const FIELD_X = PAD + 112
const SEND = { x: PAD, y: SCREEN_PX.h - 106, w: 176, h: 62 }
const CARET = { w: 24, h: 7, gap: 6 }
/** The screen's clock, in seconds from power-on: the logo shows, the mail window comes up, then it types. */
const BOOT = { logoIn: 0.25, logoOut: [0.65, 0.9], ui: [0.75, 1.2], type: 1.35 }
/** After the typing the caret blinks as the heading's does (globals.css), four times, then stays. */
const CARET_BLINK = { period: 1.1, times: 4 }
/** How far through the fold the screen is lit: off below the first, fully on above the second. */
const POWER = [0.62, 0.95]
/** The fold the screen powers on at: the lid is all but open by then. */
const POWER_ON = 0.8

/** Where a point of the screen's canvas sits on the lid's underside (x, z). */
function onScreen(px: number, py: number) {
  return { x: (px / SCREEN_PX.w - 0.5) * SCREEN.w, z: SCREEN.z + (0.5 - py / SCREEN_PX.h) * SCREEN.d }
}

/* ---------- the deck (the flat of the base's top), in canvas pixels, the hinge side at the top ---------- */

const DECK = { w: SLAB.w - 0.3, d: SLAB.d - 0.3 }
const DECK_PX = { w: 1024, h: Math.round((1024 * DECK.d) / DECK.w) }
/** The deck's plate, a hair over the chassis's top. */
const PLATE_Y = 0.0012
/** The keys: their height, how far below their rest they wait (under the plate), how far a press takes one
 *  down, and their corners, in plan and over the top edge. */
const KEY = { h: 0.013, drop: 0.024, travel: 0.0065, plan: 0.014, edge: 0.005 }
const KEY_Y = PLATE_Y + 0.0012 + KEY.h / 2
/** The keyboard: its left edge, first row, the gap between keys, and the rows' heights. */
const KB = { left: 78, top: 46, gap: 7, fnRow: 30, row: 52 }
const UNIT = (DECK_PX.w - KB.left * 2) / 15

/** Where a point of the deck's canvas sits on the base (x, z). */
function onDeck(px: number, py: number) {
  return { x: (px / DECK_PX.w - 0.5) * DECK.w, z: (py / DECK_PX.h - 0.5) * DECK.d }
}

const ones = (chars: string) => chars.split('').map((k): [string, number] => [k, 1])
/** Each row is 15 key widths: function keys, numbers, tab, caps, shift, and the bottom row with the space bar
 *  and the arrow keys' inverted T. A key is named by its legend, or by what it is when the legend is a mark. */
const ROWS: [string, number][][] = [
  ['esc', ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`), 'power'].map((k): [string, number] => [k, 15 / 14]),
  [...ones('`1234567890-='), ['delete', 2]],
  [['tab', 1.5], ...ones('QWERTYUIOP[]'), ['\\', 1.5]],
  [['caps lock', 1.75], ...ones("ASDFGHJKL;'"), ['return', 2.25]],
  [['shift', 2.25], ...ones('ZXCVBNM,./'), ['right shift', 2.75]],
  [['fn', 1], ['control', 1], ['option', 1], ['command', 1.25], ['space', 5.5], ['right command', 1.25], ['right option', 1], ['arrows', 3]],
]

type Key = {
  name: string
  /** Its rect on the deck's canvas. */
  px: { x: number; y: number; w: number; h: number }
  /** Its middle on the base, and its size. */
  x: number
  z: number
  w: number
  d: number
  /** When it starts to rise, as a share of the rise: a wave from the back left. */
  delay: number
}

function layoutKeys() {
  const keys: Key[] = []
  const add = (name: string, x: number, y: number, w: number, h: number, row: number) => {
    const at = onDeck(x + w / 2, y + h / 2)
    const across = (x + w / 2 - KB.left) / (DECK_PX.w - KB.left * 2)
    keys.push({
      name,
      px: { x, y, w, h },
      x: at.x,
      z: at.z,
      w: (w / DECK_PX.w) * DECK.w,
      d: (h / DECK_PX.h) * DECK.d,
      delay: 0.6 * (0.8 * across + 0.2 * (row / (ROWS.length - 1))),
    })
  }
  let y = KB.top
  ROWS.forEach((row, r) => {
    const kh = r === 0 ? KB.fnRow : KB.row
    let x = KB.left
    row.forEach(([name, u]) => {
      const kw = u * UNIT - KB.gap
      if (name === 'arrows') {
        const third = (kw - KB.gap * 2) / 3
        const half = (kh - KB.gap) / 2
        add('up', x + third + KB.gap, y, third, half, r)
        ;['left', 'down', 'right'].forEach((n, i) => add(n, x + i * (third + KB.gap), y + half + KB.gap, third, half, r))
      } else add(name, x, y, kw, kh, r)
      x += u * UNIT
    })
    y += kh + KB.gap
  })
  return { keys, bottom: y - KB.gap }
}

const { keys: KEYS, bottom: KEYS_BOTTOM } = layoutKeys()
const KEY_INDEX = new Map(KEYS.map((k, i) => [k.name, i] as [string, number]))
const TRACKPAD = (() => {
  const w = UNIT * 6.4
  const top = KEYS_BOTTOM + KB.gap + 30
  return { x: (DECK_PX.w - w) / 2, y: top, w, h: DECK_PX.h - top - 40 }
})()
/** The key legends' canvas: the keyboard's own rows, cut from the deck's canvas. */
const LEGENDS_PX = { w: DECK_PX.w, top: KB.top - 8, h: KEYS_BOTTOM - KB.top + 16 }

/* ---------- the typing ---------- */

/** The body, down to the line where the reason goes (where the caret waits). */
const BODY = (() => {
  const lines = CONTACT_BODY.split('\n')
  const stop = lines.findIndex((line) => line.endsWith(':'))
  return lines.slice(0, stop < 0 ? lines.length : stop + 1)
})()

/** The keys a character is typed with: capitals and the colon take shift. */
function keysFor(ch: string) {
  if (ch === ' ') return ['space']
  if (ch === ':') return ['shift', ';']
  if (ch >= 'A' && ch <= 'Z') return ['shift', ch]
  return [ch.toUpperCase()]
}

/** One keystroke: when it lands (seconds after the typing starts), where the caret is after it (body line and
 *  characters typed on it), and the keys it presses. */
type Stroke = { at: number; line: number; col: number; keys: number[] }

const STROKES = (() => {
  const strokes: Stroke[] = []
  const index = (names: string[]) => names.map((n) => KEY_INDEX.get(n)).filter((i): i is number => i !== undefined)
  let t = 0
  let n = 0
  BODY.forEach((text, line) => {
    if (line > 0) {
      t += 0.22
      strokes.push({ at: t, line, col: 0, keys: index(['return']) })
    }
    for (let c = 0; c < text.length; c++) {
      t += 0.032 + jitter(n++) * 0.036 + (text[c] === ' ' ? 0.018 : 0)
      strokes.push({ at: t, line, col: c + 1, keys: index(keysFor(text[c])) })
    }
  })
  return strokes
})()
/** When the typing is done, on the screen's clock. */
const TYPED_AT = BOOT.type + (STROKES.length ? STROKES[STROKES.length - 1].at : 0)
/** A clock past everything, for reduced motion: the email written, the caret still. */
const SETTLED = TYPED_AT + CARET_BLINK.period * CARET_BLINK.times + 1

/* ---------- textures ---------- */

/** True when the faces the laptop draws with are in, so what it draws now is final. */
export function laptopFontLoaded() {
  const body = bodyFont().split(',')[0].trim()
  const display = displayFont().split(',')[0].trim()
  try {
    const fonts = document.fonts
    if (!fonts) return true
    return fonts.check(`400 28px ${body}`) && fonts.check(`600 28px ${body}`) && fonts.check(`800 120px ${display}`)
  } catch {
    return false
  }
}

/** The deck's finish, as a colour map over the chassis's own colour (white keeps it): the keyboard's dark
 *  well, the speaker perforations either side, and the trackpad, a shade darker in a fine groove. */
function drawDeck(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.beginPath()
  ctx.roundRect(KB.left - 9, KB.top - 9, w - KB.left * 2 + 18, KEYS_BOTTOM - KB.top + 18, 12)
  ctx.fillStyle = '#4a4850'
  ctx.fill()

  ctx.fillStyle = '#45434c'
  for (const x0 of [18, w - 56]) {
    for (let x = x0; x <= x0 + 38; x += 9.5)
      for (let y = KB.top + 4; y <= KEYS_BOTTOM - 4; y += 9.5) {
        ctx.beginPath()
        ctx.arc(x, y, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }
  }

  ctx.beginPath()
  ctx.roundRect(TRACKPAD.x, TRACKPAD.y, TRACKPAD.w, TRACKPAD.h, 18)
  ctx.fillStyle = '#d6d4dc'
  ctx.fill()
  ctx.strokeStyle = '#6e6c76'
  ctx.lineWidth = 2.5
  ctx.stroke()
}

/** The keyboard's light, used as an emissive map: violet from under every key. The keys cover most of it; it
 *  shows in the gaps between them. */
function drawBacklight(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  ctx.shadowColor = 'rgba(150, 70, 255, 0.9)'
  ctx.shadowBlur = 8
  ctx.fillStyle = 'rgba(150, 70, 255, 0.5)'
  KEYS.forEach(({ px }) => {
    ctx.beginPath()
    ctx.roundRect(px.x - 2, px.y - 2, px.w + 4, px.h + 4, 8)
    ctx.fill()
  })
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
}

/** The keys' legends, white on black, each in its key's own rect (the key shader reads them from there). */
function drawLegends(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const font = bodyFont()
  const mid = DECK_PX.w / 2
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#fff'
  ctx.textBaseline = 'middle'
  const named: Record<string, string> = { 'right shift': 'shift', 'right command': 'command', 'right option': 'option' }
  KEYS.forEach(({ name, px }) => {
    const x = px.x
    const y = px.y - LEGENDS_PX.top
    const cx = x + px.w / 2
    const cy = y + px.h / 2
    if (name === 'space') return
    if (name === 'power') {
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2)
      ctx.stroke()
      return
    }
    const arrow = ['up', 'right', 'down', 'left'].indexOf(name)
    if (arrow >= 0) {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate((arrow * Math.PI) / 2)
      ctx.beginPath()
      ctx.moveTo(0, -4)
      ctx.lineTo(4.5, 3)
      ctx.lineTo(-4.5, 3)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
      return
    }
    const label = named[name] ?? name
    if (label.length === 1) {
      ctx.font = `500 19px ${font}`
      ctx.textAlign = 'center'
      ctx.fillText(label, cx, cy + 1)
      return
    }
    if (/^F\d+$/.test(label) || label === 'esc') {
      ctx.font = `500 12px ${font}`
      ctx.textAlign = 'center'
      ctx.fillText(label, cx, cy + 1)
      return
    }
    // Words sit low, toward the outside edge, as on a Mac keyboard.
    ctx.font = `500 11px ${font}`
    const room = px.w - 14
    const size = Math.min(11, (11 * room) / ctx.measureText(label).width)
    ctx.font = `500 ${size.toFixed(2)}px ${font}`
    const left = cx < mid
    ctx.textAlign = left ? 'left' : 'right'
    ctx.fillText(label, left ? x + 7 : x + px.w - 7, y + px.h - 11)
  })
}

/** The brand mark, "D_", as the header sets it: the heavy wide D and the violet cursor after it. */
function drawLogo(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  const size = 150
  ctx.font = `800 ${size}px ${displayFont()}`
  ctx.fontStretch = 'expanded'
  ctx.letterSpacing = `${-0.035 * size}px`
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  const d = ctx.measureText('D').width
  const bar = { w: size * 0.46, h: size * 0.13, gap: size * 0.07 }
  const x = (w - (d + bar.gap + bar.w)) / 2
  const base = h / 2 + size * 0.36
  ctx.fillStyle = '#fff'
  ctx.fillText('D', x, base)
  ctx.fillStyle = VIOLET
  ctx.fillRect(x + d + bar.gap, base - bar.h, bar.w, bar.h)
  ctx.letterSpacing = '0px'
  ctx.fontStretch = 'normal'
}

/** A soft diagonal band of light, kept clear of the left and right edges so it can slide off them. */
function drawGlare(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  ctx.save()
  ctx.translate(w * 0.42, h / 2)
  ctx.rotate(0.42)
  const band = w * 0.13
  const g = ctx.createLinearGradient(-band, 0, band, 0)
  g.addColorStop(0, 'rgba(255,255,255,0)')
  g.addColorStop(0.42, 'rgba(255,255,255,0.9)')
  g.addColorStop(0.62, 'rgba(255,255,255,0.45)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(-band, -h, band * 2, h * 2)
  ctx.restore()
}

/** A body line as drawn: its middle (canvas y) and where the caret goes after each character (xs[0] is the
 *  line's start). A blank line is half a line; the caret passes through it. */
type Line = { y: number; xs: number[] }

/**
 * The email the Contact section starts, in a mail window: the address and subject, the whole body (the
 * typing uncovers it), the send key and the window's tools. Returns where each body line sits.
 */
function drawCompose(ctx: CanvasRenderingContext2D, w: number, h: number): Line[] {
  const font = bodyFont()
  ctx.fillStyle = SCREEN_BLACK
  ctx.fillRect(0, 0, w, h)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const rule = (y: number) => {
    ctx.fillStyle = 'rgba(255,255,255,0.16)'
    ctx.fillRect(PAD, y, w - PAD * 2, 2)
  }
  const label = (text: string, y: number) => {
    ctx.font = `400 26px ${font}`
    ctx.fillStyle = 'rgba(255,255,255,0.46)'
    ctx.fillText(text, PAD, y)
  }
  const tool = 'rgba(255,255,255,0.5)'

  // Title bar: the window's three dots, its name, and minimise and close.
  ctx.fillStyle = 'rgba(255,255,255,0.4)'
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.arc(PAD + 7 + i * 24, 44, 7, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.font = `600 24px ${font}`
  ctx.fillStyle = 'rgba(255,255,255,0.72)'
  ctx.textAlign = 'center'
  ctx.fillText('New message', w / 2, 44)
  ctx.textAlign = 'left'
  ctx.strokeStyle = tool
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(w - PAD - 66, 52)
  ctx.lineTo(w - PAD - 48, 52)
  ctx.moveTo(w - PAD - 18, 35)
  ctx.lineTo(w - PAD, 53)
  ctx.moveTo(w - PAD, 35)
  ctx.lineTo(w - PAD - 18, 53)
  ctx.stroke()
  rule(82)

  // To: the address in a violet chip; copies at the far end.
  label('To', 130)
  ctx.font = `500 28px ${font}`
  const chip = ctx.measureText(EMAIL).width + 36
  ctx.beginPath()
  ctx.roundRect(FIELD_X, 107, chip, 46, 23)
  ctx.fillStyle = 'rgba(144,4,239,0.5)'
  ctx.fill()
  ctx.strokeStyle = VIOLET_ON_DARK
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = '#f3ebff'
  ctx.fillText(EMAIL, FIELD_X + 18, 131)
  ctx.font = `400 24px ${font}`
  ctx.fillStyle = 'rgba(255,255,255,0.4)'
  ctx.textAlign = 'right'
  ctx.fillText('Cc   Bcc', w - PAD, 130)
  ctx.textAlign = 'left'
  rule(178)

  label('Subject', 226)
  ctx.font = `600 28px ${font}`
  ctx.fillStyle = 'rgba(255,255,255,0.94)'
  ctx.fillText(CONTACT_SUBJECT, FIELD_X, 226)
  rule(274)

  // The body, all of it; masks over the glass cover what is not typed yet.
  ctx.font = `400 28px ${font}`
  ctx.fillStyle = 'rgba(255,255,255,0.84)'
  const lines: Line[] = []
  let y = 330
  BODY.forEach((text) => {
    if (!text) {
      lines.push({ y: y - 11, xs: [PAD] })
      y += 22
      return
    }
    ctx.fillText(text, PAD, y)
    const xs = [PAD]
    for (let c = 1; c <= text.length; c++) xs.push(PAD + ctx.measureText(text.slice(0, c)).width)
    lines.push({ y, xs })
    y += 44
  })

  // The send key.
  ctx.beginPath()
  ctx.roundRect(SEND.x, SEND.y, SEND.w, SEND.h, SEND.h / 2)
  ctx.fillStyle = VIOLET
  ctx.fill()
  ctx.font = `600 28px ${font}`
  ctx.fillStyle = '#ffffff'
  ctx.fillText('Send', SEND.x + 34, SEND.y + SEND.h / 2 + 1)
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 3.5
  const ax = SEND.x + 124
  const ay = SEND.y + SEND.h / 2
  ctx.beginPath()
  ctx.moveTo(ax - 8, ay + 8)
  ctx.lineTo(ax + 8, ay - 8)
  ctx.moveTo(ax - 5, ay - 8)
  ctx.lineTo(ax + 8, ay - 8)
  ctx.lineTo(ax + 8, ay + 5)
  ctx.stroke()

  // The window's tools beside it: text format, attach, and discard at the far end.
  const ty = SEND.y + SEND.h / 2
  let tx = SEND.x + SEND.w + 46
  ctx.font = `600 30px ${font}`
  ctx.fillStyle = tool
  ctx.textAlign = 'center'
  ctx.fillText('A', tx, ty - 3)
  ctx.textAlign = 'left'
  ctx.fillRect(tx - 12, ty + 14, 24, 3)
  tx += 58
  ctx.strokeStyle = tool
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(tx + 6, ty - 6)
  ctx.lineTo(tx + 6, ty + 8)
  ctx.arc(tx, ty + 8, 6, 0, Math.PI)
  ctx.lineTo(tx - 6, ty - 10)
  ctx.arc(tx + 3, ty - 10, 9, Math.PI, 0)
  ctx.lineTo(tx + 12, ty + 10)
  ctx.stroke()
  const bx = w - PAD - 14
  ctx.beginPath()
  ctx.moveTo(bx - 14, ty - 12)
  ctx.lineTo(bx + 14, ty - 12)
  ctx.moveTo(bx - 5, ty - 12)
  ctx.lineTo(bx - 5, ty - 17)
  ctx.lineTo(bx + 5, ty - 17)
  ctx.lineTo(bx + 5, ty - 12)
  ctx.moveTo(bx - 10, ty - 7)
  ctx.lineTo(bx - 8, ty + 15)
  ctx.lineTo(bx + 8, ty + 15)
  ctx.lineTo(bx + 10, ty - 7)
  ctx.stroke()
  return lines
}

/* ---------- builder ---------- */

/** A rounded rectangle on the lid's underside, facing down (out of the lid), canvas top toward the lid's front
 *  edge (the screen's top once open). */
function underPlane(w: number, d: number, r: number) {
  return roundedPlane(w, d, r).rotateX(Math.PI)
}

/** A flat shape (in XY, facing +z) turned to face down out of the lid, its top toward the lid's front edge. */
function facingOut<T extends THREE.BufferGeometry>(g: T) {
  return g.rotateX(Math.PI / 2)
}

/** A flat shape (in XY, facing +z) turned to face up, its top toward the back (the hinge). */
function facingUp<T extends THREE.BufferGeometry>(g: T) {
  return g.rotateX(-Math.PI / 2)
}

/**
 * Keys that keep the same rounded corners at any size: the geometry is one unit box, and the shader moves
 * each vertex to its own key's corner by that key's size (aSize), so a space bar is rounded like a letter key.
 * Each key also reads its legend from its rect of the legend sheet (aLegend), lit by the backlight, and takes
 * a violet glow of its own (aGlow) when it is pressed.
 */
const UNIT_R = 0.25
function keyMaterial(legends: THREE.Texture, backlight: { value: number }) {
  const material = new THREE.MeshStandardMaterial({ color: '#131118', metalness: 0.15, roughness: 0.5 })
  const f = (v: number) => v.toFixed(4)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLegends = { value: legends }
    shader.uniforms.uBacklight = backlight
    shader.uniforms.uLegend = { value: PALETTE.etch.clone() }
    shader.uniforms.uFlash = { value: new THREE.Color(VIOLET) }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec3 aSize;
attribute vec4 aLegend;
attribute float aGlow;
varying vec2 vKeyUv;
varying vec4 vLegend;
varying float vGlow;
const vec3 KEY_R = vec3(${f(KEY.plan)}, ${f(KEY.edge)}, ${f(KEY.plan)});`,
      )
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(normal / KEY_R);')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = (position - normal * ${f(UNIT_R)}) / ${f(0.5 - UNIT_R)} * (aSize * 0.5 - KEY_R) + normal * KEY_R;
vKeyUv = transformed.xz / aSize.xz + 0.5;
vLegend = aLegend;
vGlow = aGlow;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uLegends;
uniform float uBacklight;
uniform vec3 uLegend;
uniform vec3 uFlash;
varying vec2 vKeyUv;
varying vec4 vLegend;
varying float vGlow;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += uLegend * (texture2D(uLegends, vLegend.xy + vKeyUv * vLegend.zw).r * uBacklight) + uFlash * vGlow;`,
      )
  }
  return material
}

/**
 * The deck's plate: the base's chassis finish (its own colour object, so they match as it changes), with the
 * deck's details drawn in by `detail` (0 the bare chassis, 1 the well, perforations and trackpad) and the
 * keyboard's light in its emissive map.
 */
function deckMaterial(chassis: THREE.MeshPhysicalMaterial, finish: THREE.Texture, light: THREE.Texture, detail: { value: number }) {
  const material = new THREE.MeshPhysicalMaterial({
    metalness: chassis.metalness,
    roughness: chassis.roughness,
    clearcoat: chassis.clearcoat,
    clearcoatRoughness: chassis.clearcoatRoughness,
    map: finish,
    emissive: '#ffffff',
    emissiveMap: light,
    emissiveIntensity: 0,
  })
  material.color = chassis.color
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDetail = detail
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDetail;')
      .replace('#include <map_fragment>', 'diffuseColor *= mix(vec4(1.0), texture2D(map, vMapUv), uDetail);')
  }
  return material
}

export type LaptopFrame = {
  /** 0 the stack, 1 the open laptop. */
  fold: number
  dt: number
  /** The base's and the lid's thickness as a share of a slab's (the laptop's parts keep their own). */
  baseScale: number
  lidScale: number
  /** The laptop's turn about the vertical, which the glare follows. */
  turn: number
  mailHover: boolean
  reduced: boolean
}

export type Laptop = {
  /** On the base's top: the deck and the keys. */
  deck: THREE.Group
  /** On the lid's top (its back once open): the logo. */
  cover: THREE.Group
  /** Under the lid: the glass front, the camera and the screen. */
  screen: THREE.Group
  textures: THREE.Texture[]
  /** Glass materials that take the scene's environment map as their own, as the slabs' do. */
  lit: THREE.MeshPhysicalMaterial[]
  /** Plays the laptop for a point of the fold. */
  update: (frame: LaptopFrame) => void
  /** Back to hidden and powered off. */
  reset: () => void
  /** Draw the canvases again (once the faces have loaded). */
  redraw: () => void
  dispose: () => void
}

/** Builds the laptop's parts. `chassis` is the base's own finish, which the deck takes on. */
export function createLaptop(maxAniso: number, chassis: THREE.MeshPhysicalMaterial): Laptop {
  const disposables: { dispose: () => void }[] = []
  const keep = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item)
    return item
  }
  const canvas = (w: number, h: number) => {
    const c = canvasTexture(w, h, maxAniso)
    keep(c.tex)
    return c
  }

  /* --- the deck --- */
  const deck = new THREE.Group()
  deck.visible = false
  deck.position.y = TOP

  const finish = canvas(DECK_PX.w, DECK_PX.h)
  drawDeck(finish.ctx, DECK_PX.w, DECK_PX.h)
  finish.tex.needsUpdate = true
  const deckLight = canvas(DECK_PX.w, DECK_PX.h)
  drawBacklight(deckLight.ctx, DECK_PX.w, DECK_PX.h)
  deckLight.tex.needsUpdate = true
  const detail = { value: 0 }
  const plateMat = keep(deckMaterial(chassis, finish.tex, deckLight.tex, detail))
  const plate = new THREE.Mesh(keep(facingUp(new THREE.PlaneGeometry(DECK.w, DECK.d))), plateMat)
  plate.position.y = PLATE_Y

  // The keys, one instanced draw.
  const legends = canvas(LEGENDS_PX.w, LEGENDS_PX.h)
  legends.tex.colorSpace = THREE.NoColorSpace
  legends.tex.flipY = false
  const backlight = { value: 0 }
  const keyGeo = keep(new RoundedBoxGeometry(1, 1, 1, 2, UNIT_R))
  const size = new Float32Array(KEYS.length * 3)
  const legend = new Float32Array(KEYS.length * 4)
  KEYS.forEach((k, i) => {
    size.set([k.w, KEY.h, k.d], i * 3)
    legend.set(
      [k.px.x / LEGENDS_PX.w, (k.px.y - LEGENDS_PX.top) / LEGENDS_PX.h, k.px.w / LEGENDS_PX.w, k.px.h / LEGENDS_PX.h],
      i * 4,
    )
  })
  const glow = new THREE.InstancedBufferAttribute(new Float32Array(KEYS.length), 1)
  glow.setUsage(THREE.DynamicDrawUsage)
  keyGeo.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 3))
  keyGeo.setAttribute('aLegend', new THREE.InstancedBufferAttribute(legend, 4))
  keyGeo.setAttribute('aGlow', glow)
  const keys = keep(new THREE.InstancedMesh(keyGeo, keep(keyMaterial(legends.tex, backlight)), KEYS.length))
  keys.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  keys.frustumCulled = false // they move, so stored bounds would go stale
  const keyY = new Float64Array(KEYS.length).fill(NaN)
  const pressAt = new Float64Array(KEYS.length).fill(-1e3)
  const RETURN = KEY_INDEX.get('return') ?? -1

  deck.add(plate, keys)

  /* --- the lid's back: the logo --- */
  const logoC = canvas(512, 256)
  const cover = new THREE.Group()
  cover.visible = false
  cover.position.y = TOP
  const coverMat = keep(
    new THREE.MeshBasicMaterial({ map: logoC.tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  const coverLogo = new THREE.Mesh(keep(facingUp(new THREE.PlaneGeometry(0.5, 0.25))), coverMat)
  coverLogo.position.y = PLATE_Y
  cover.add(coverLogo)

  /* --- the screen --- */
  const screen = new THREE.Group()
  screen.visible = false
  screen.position.y = -TOP
  const layer = (n: number) => -LAYER * n

  // The front: black glass, the same as the screen's, so the two read as one sheet until the screen lights.
  const glassParams = { color: '#040307', roughness: 0.16, metalness: 0, envMapIntensity: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }
  const frontMat = keep(new THREE.MeshPhysicalMaterial(glassParams))
  const front = new THREE.Mesh(keep(underPlane(FRONT.w, FRONT.d, FRONT.r)), frontMat)
  front.position.y = layer(1)

  // The camera: a lens in a ring.
  const ringMat = keep(new THREE.MeshStandardMaterial({ color: '#17151e', metalness: 0.6, roughness: 0.35 }))
  const ring = new THREE.Mesh(keep(facingOut(new THREE.RingGeometry(CAM.lens, CAM.ring, 36))), ringMat)
  ring.position.set(0, layer(2), CAM.z)
  const lensMat = keep(
    new THREE.MeshPhysicalMaterial({ color: '#0b0718', metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04 }),
  )
  const lens = new THREE.Mesh(keep(facingOut(new THREE.CircleGeometry(CAM.lens, 28))), lensMat)
  lens.position.set(0, layer(2), CAM.z)

  // The screen, lit from within by the mail window.
  const screenC = canvas(SCREEN_PX.w, SCREEN_PX.h)
  const glassMat = keep(litMaterial(screenC.tex, glassParams.color))
  glassMat.emissive.set('#ffffff') // the window's own colours, the violet included
  glassMat.emissiveIntensity = 0
  const glass = new THREE.Mesh(keep(underPlane(SCREEN.w, SCREEN.d, 0.02)), glassMat)
  glass.position.set(0, layer(2), SCREEN.z)

  // Masks over the body text not typed yet: the same glass, lit to the screen's own black, so they cannot be
  // told from it.
  const maskMat = keep(new THREE.MeshPhysicalMaterial({ ...glassParams, emissive: SCREEN_BLACK, emissiveIntensity: 0 }))
  const maskGeo = keep(facingOut(new THREE.PlaneGeometry(1, 1)))
  const masks = BODY.map(() => {
    const m = new THREE.Mesh(maskGeo, maskMat)
    m.position.y = layer(3)
    m.visible = false
    return m
  })

  // The logo the screen powers on with.
  const logoMat = keep(
    new THREE.MeshBasicMaterial({ map: logoC.tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  const logo = new THREE.Mesh(keep(facingOut(new THREE.PlaneGeometry(0.64, 0.32))), logoMat)
  const logoAt = onScreen(SCREEN_PX.w / 2, SCREEN_PX.h / 2)
  logo.position.set(logoAt.x, layer(4), logoAt.z)
  logo.visible = false

  // The caret, the logo's underscore in the violet the page uses on dark.
  const caretMat = keep(new THREE.MeshBasicMaterial({ color: VIOLET_ON_DARK, toneMapped: false }))
  const caret = new THREE.Mesh(keep(facingOut(new THREE.PlaneGeometry(CARET.w * SPX, CARET.h * SPX))), caretMat)
  caret.visible = false

  // The send key's glow: its own shape, added to the light already there.
  const sendMat = keep(
    new THREE.MeshBasicMaterial({
      color: VIOLET_ON_DARK,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  const send = new THREE.Mesh(keep(underPlane(SEND.w * SPX, SEND.h * SPX, (SEND.h * SPX) / 2)), sendMat)
  const sendAt = onScreen(SEND.x + SEND.w / 2, SEND.y + SEND.h / 2)
  send.position.set(sendAt.x, layer(4), sendAt.z)
  send.visible = false

  // A glare on the glass, which slides across as the laptop turns.
  const glareC = canvas(256, 256)
  drawGlare(glareC.ctx, 256, 256)
  glareC.tex.needsUpdate = true
  const glareMat = keep(
    new THREE.MeshBasicMaterial({ map: glareC.tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  const glare = new THREE.Mesh(keep(underPlane(FRONT.w, FRONT.d, FRONT.r)), glareMat)
  glare.position.y = layer(5)

  screen.add(front, ring, lens, glass, ...masks, logo, caret, send, glare)

  /* --- drawing: what uses the page's faces, drawn again once they are in --- */
  let lines: Line[] = []
  const redraw = () => {
    lines = drawCompose(screenC.ctx, SCREEN_PX.w, SCREEN_PX.h)
    drawLegends(legends.ctx, LEGENDS_PX.w, LEGENDS_PX.h)
    drawLogo(logoC.ctx, 512, 256)
    screenC.tex.needsUpdate = legends.tex.needsUpdate = logoC.tex.needsUpdate = true
  }
  redraw()

  /* --- playing --- */
  /** Seconds since the screen powered on, -1 while it is off. */
  let clock = -1
  /** Keystrokes played so far. */
  let played = 0
  /** The send and return keys' light, eased. */
  let hover = 0
  const m = new THREE.Matrix4()

  const update = ({ fold, dt, baseScale, lidScale, turn, mailHover, reduced }: LaptopFrame) => {
    deck.visible = fold > 0.3
    cover.visible = fold > 0.18 && fold < 0.6
    screen.visible = fold > 0.36
    deck.scale.y = 1 / baseScale
    cover.scale.y = screen.scale.y = 1 / lidScale
    detail.value = smoothstep(0.3, 0.5, fold)
    const light = smoothstep(0.5, 0.88, fold)
    plateMat.emissiveIntensity = 0.8 * light
    backlight.value = 0.75 * light
    coverMat.opacity = 0.7 * smoothstep(0.2, 0.32, fold) * (1 - smoothstep(0.42, 0.56, fold))

    // The screen's clock: it starts once the lid is all but open, and stops when the screen is dark again.
    const power = smoothstep(POWER[0], POWER[1], fold)
    const wasOn = clock >= 0
    if (reduced) clock = fold >= 1 ? SETTLED : -1
    else if (clock < 0) clock = fold >= POWER_ON ? 0 : -1
    else if (power <= 0) clock = -1
    else clock += dt
    if (wasOn && clock < 0) {
      played = 0
      pressAt.fill(-1e3)
    }

    const logoOn = smoothstep(0, BOOT.logoIn, clock) * (1 - smoothstep(BOOT.logoOut[0], BOOT.logoOut[1], clock)) * power
    logoMat.opacity = logoOn
    logo.visible = logoOn > 0
    const ui = smoothstep(BOOT.ui[0], BOOT.ui[1], clock) * power
    glassMat.emissiveIntensity = maskMat.emissiveIntensity = 1.15 * ui

    // Typing: each keystroke that is due presses its keys; the masks and the caret follow the last one.
    const typing = clock - BOOT.type
    while (played < STROKES.length && STROKES[played].at <= typing) {
      STROKES[played].keys.forEach((k) => (pressAt[k] = BOOT.type + STROKES[played].at))
      played++
    }
    const last = played > 0 ? STROKES[played - 1] : null
    const at = { line: last ? last.line : 0, col: last ? last.col : 0 }
    lines.forEach((line, i) => {
      const mask = masks[i]
      const end = line.xs.length - 1
      const from = i < at.line ? end : i === at.line ? at.col : 0
      mask.visible = from < end
      if (!mask.visible) return
      const x0 = line.xs[from] - 1
      const x1 = line.xs[end] + 8
      const c = onScreen((x0 + x1) / 2, line.y)
      mask.position.x = c.x
      mask.position.z = c.z
      mask.scale.set((x1 - x0) * SPX, 1, 44 * SPX)
    })
    const line = lines[at.line]
    if (line) {
      const cx = line.xs[at.col] + (at.col > 0 ? CARET.gap : 0)
      const c = onScreen(cx + CARET.w / 2, line.y + 12 + CARET.h / 2)
      caret.position.set(c.x, layer(4), c.z)
    }
    const since = clock - TYPED_AT
    const blinking = since >= 0 && since < CARET_BLINK.period * CARET_BLINK.times
    caret.visible = ui > 0.5 && (!blinking || since % CARET_BLINK.period < CARET_BLINK.period / 2)

    // The send key (and the return key below) light while the page's email is pointed at.
    const target = mailHover ? 1 : 0
    hover = reduced || Math.abs(hover - target) < 1e-3 ? target : hover + (target - hover) * (1 - Math.exp(-dt * 9))
    sendMat.opacity = 0.55 * hover * ui
    send.visible = sendMat.opacity > 0
    send.scale.setScalar(1 + 0.05 * hover)

    glareMat.opacity = 0.07 * smoothstep(0.45, 0.8, fold)
    glare.visible = glareMat.opacity > 0
    glareC.tex.offset.x = -(turn - 0.4) * 1.1

    // The keys rise out of the well in a wave, overshooting a touch; a press takes one down and lights it.
    const rise = clamp01((fold - 0.42) / 0.4)
    let moved = false
    let lit = false
    KEYS.forEach((k, i) => {
      const t = clamp01((rise - k.delay) / 0.4)
      const ago = clock - pressAt[i]
      const press = ago < 0 || ago >= 0.16 ? 0 : ago < 0.04 ? ago / 0.04 : 1 - (ago - 0.04) / 0.12
      const y = KEY_Y - KEY.drop * (1 - (t >= 1 ? 1 : backOut(t))) - KEY.travel * press
      if (y !== keyY[i]) {
        keyY[i] = y
        keys.setMatrixAt(i, m.makeTranslation(k.x, y, k.z))
        moved = true
      }
      const flash = ago < 0 || ago >= 0.26 ? 0 : Math.pow(1 - ago / 0.26, 2)
      const g = Math.fround(Math.max(0.7 * flash, i === RETURN ? 0.6 * hover : 0) * light)
      if (g !== glow.array[i]) {
        glow.array[i] = g
        lit = true
      }
    })
    if (moved) keys.instanceMatrix.needsUpdate = true
    if (lit) glow.needsUpdate = true
  }

  const reset = () => {
    deck.visible = cover.visible = screen.visible = false
    clock = -1
    played = 0
    hover = 0
    keyY.fill(NaN)
    pressAt.fill(-1e3)
    glow.array.fill(0)
    glow.needsUpdate = true
    caret.visible = logo.visible = send.visible = false
    masks.forEach((mask) => (mask.visible = false))
  }

  return {
    deck,
    cover,
    screen,
    textures: [finish.tex, deckLight.tex, legends.tex, logoC.tex, screenC.tex, glareC.tex],
    lit: [frontMat, glassMat, maskMat],
    update,
    reset,
    redraw,
    dispose: () => disposables.forEach((d) => d.dispose()),
  }
}
