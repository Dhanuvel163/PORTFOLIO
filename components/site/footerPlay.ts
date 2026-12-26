import { gsap } from '@/lib/gsap'

/*
  The footer's name, to play with (Footer.tsx). Its letters hop as the pointer runs over them, or when tapped. Its
  violet full stop is loose: drag it and throw it, or tap it and it jumps. It falls, bounces off the letters as they
  are drawn and comes to rest on whatever it lands on, then hops home to end the name again. Tapped while it is in
  the air it goes up again, and say() keeps count of the kicks in a row. It flies within the footer's play area
  (data-play): the footer under the Contact act, whose sides and top it bounces off.
  Worked in em, the name's own size, so it plays the same at every width. Transforms only, and the ticker runs only
  while something moves.
*/

type Knot = [number, number]

// The display face's letters' top edges, measured column by column at 1000px and simplified to within 0.006em:
// [x, top] in em, x from the letter box's left edge and top from the top of the line. The edge runs straight from
// point to point; outside them the letter has no ink.
const TOPS: Record<string, Knot[]> = {
  D: [
    [0.086, 0.117], [0.504, 0.117], [0.587, 0.126], [0.667, 0.148], [0.75, 0.191], [0.818, 0.256], [0.841, 0.292],
    [0.86, 0.336], [0.872, 0.383], [0.875, 0.41], [0.877, 0.433],
  ],
  h: [
    [0.066, 0.08], [0.249, 0.08], [0.251, 0.343], [0.319, 0.296], [0.387, 0.272], [0.488, 0.265], [0.548, 0.274],
    [0.604, 0.296], [0.65, 0.337], [0.679, 0.393], [0.688, 0.426], [0.692, 0.461],
  ],
  a: [
    [0.038, 0.644], [0.043, 0.613], [0.053, 0.587], [0.054, 0.416], [0.057, 0.401], [0.071, 0.365], [0.097, 0.336],
    [0.144, 0.305], [0.223, 0.279], [0.321, 0.266], [0.443, 0.266], [0.584, 0.292], [0.625, 0.313], [0.663, 0.348],
    [0.68, 0.38], [0.685, 0.397], [0.69, 0.423], [0.691, 0.655], [0.693, 0.668], [0.714, 0.69], [0.775, 0.691],
  ],
  n: [
    [0.066, 0.277], [0.214, 0.277], [0.228, 0.364], [0.236, 0.364], [0.267, 0.331], [0.303, 0.304], [0.379, 0.274],
    [0.488, 0.265], [0.563, 0.278], [0.615, 0.303], [0.653, 0.341], [0.679, 0.393], [0.688, 0.426], [0.692, 0.461],
  ],
  v: [[0.004, 0.277], [0.203, 0.278], [0.307, 0.522], [0.353, 0.641], [0.362, 0.639], [0.406, 0.523], [0.509, 0.277], [0.703, 0.277]],
  e: [
    [0.043, 0.515], [0.049, 0.476], [0.056, 0.449], [0.076, 0.401], [0.105, 0.362], [0.154, 0.321], [0.27, 0.276],
    [0.425, 0.265], [0.558, 0.287], [0.65, 0.334], [0.685, 0.368], [0.717, 0.419], [0.732, 0.467], [0.736, 0.492],
    [0.738, 0.52],
  ],
  l: [[0.066, 0.079], [0.249, 0.079]],
  R: [
    [0.086, 0.117], [0.679, 0.117], [0.75, 0.132], [0.804, 0.164], [0.85, 0.218], [0.864, 0.248], [0.876, 0.298],
    [0.878, 0.316], [0.879, 0.773], [0.895, 0.803],
  ],
}

// The full stop's ink in its letter box, and the baseline it stands on: em (as measured for Hero.tsx).
const INK = { x: 0.066, y: 0.621, w: 0.218, h: 0.183 }
const BASE = 0.804

const FALL = 18 // gravity, em/s²
const KEEP = 0.42 // the share of its speed it keeps off a letter or the baseline
const KEEP_WALL = 0.6 // and off the play area's sides and top
const GRIP = 6 // how quickly it stops sliding on what it stands on, per second
const TIP = 9 // em/s²: how hard it slides off an edge it hangs over
const TOP_SPEED = 22 // em/s
const KICK = 7 // em/s, up
const LAUNCH = 0.12 // seconds a kick from rest takes to build its speed across
const RIDE = 0.03 // em: a rise it rides up rather than stops at
const WAIT = 0.8 // seconds at rest before it hops home
const PULL = 26 // the drag's spring (rad/s), a little under critically damped, so the full stop trails the hand
const PULL_DAMP = 2 * 0.7 * PULL

const LOOSE = 'Psst, the full stop is loose.'
const AWAY = 'Don’t worry, it comes back.'
const TOLD = 'Told you. Now try to keep it up.'

// The best run of kicks, kept between visits where the browser allows.
const BEST = 'footer-kicks-best'
function recall() {
  try {
    return Number(localStorage.getItem(BEST)) || 0
  } catch {
    return 0
  }
}
function keep(n: number) {
  try {
    localStorage.setItem(BEST, String(n))
  } catch {
    // Storage is off: the best lasts the visit.
  }
}

const sine = (p: number) => (1 - Math.cos(Math.PI * p)) / 2
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function footerPlay(name: HTMLElement, chars: HTMLElement[], say: (line: string) => void) {
  const area = name.closest<HTMLElement>('[data-play]') ?? name
  const dot = chars[chars.length - 1]
  const letters = chars.slice(0, -1)
  const tops = letters.map((char) => TOPS[char.textContent ?? ''] ?? [])

  // Where everything is, in em from the name's left edge and the top of its line, so it holds at any size: each
  // letter box, the full stop's ink at home, and the play area's sides and top (measured again as the page changes).
  let em = parseFloat(getComputedStyle(name).fontSize) || 16
  const box = name.getBoundingClientRect()
  const line = (chars[0].getBoundingClientRect().top - box.top) / em
  const lefts = letters.map((char) => (char.getBoundingClientRect().left - box.left) / em)
  const home = { x: (dot.getBoundingClientRect().left - box.left) / em + INK.x, y: INK.y }
  const walls = { left: 0, right: 0, top: 0 }
  const measure = () => {
    const b = name.getBoundingClientRect()
    const f = area.getBoundingClientRect()
    em = parseFloat(getComputedStyle(name).fontSize) || em
    walls.left = (f.left - b.left) / em + 0.02
    walls.right = (f.right - b.left) / em - 0.02
    walls.top = (f.top - b.top) / em - line + 0.03
  }
  measure()
  const at = (e: PointerEvent) => {
    const b = name.getBoundingClientRect()
    return { x: (e.clientX - b.left) / em, y: (e.clientY - b.top) / em - line }
  }

  // How far each letter is off the line just now, hopping: em, up is less.
  const lift = letters.map(() => 0)
  const readLift = () =>
    letters.forEach((char, i) => {
      lift[i] = (Number(gsap.getProperty(char, 'yPercent')) || 0) * 0.0094
    })

  // Letter i's top edge at x, or Infinity where it has no ink.
  const edge = (i: number, x: number) => {
    const k = tops[i]
    const u = x - lefts[i]
    if (!k.length || u < k[0][0] || u > k[k.length - 1][0]) return Infinity
    let j = 1
    while (j < k.length - 1 && k[j][0] < u) j++
    const [x0, y0] = k[j - 1]
    const [x1, y1] = k[j]
    return (x1 > x0 ? y0 + ((u - x0) / (x1 - x0)) * (y1 - y0) : Math.min(y0, y1)) + lift[i]
  }

  // What lies under the span from a to b: the highest point there of the letters and the baseline (the least y),
  // and the letter it belongs to (-1, the baseline). The edges run straight between points, so that point is at an
  // end of the span or at a point.
  const under = (a: number, b: number) => {
    let top = BASE
    let who = -1
    tops.forEach((k, i) => {
      if (!k.length) return
      const lo = Math.max(a, lefts[i] + k[0][0])
      const hi = Math.min(b, lefts[i] + k[k.length - 1][0])
      if (lo > hi) return
      let y = Math.min(edge(i, lo), edge(i, hi))
      k.forEach(([kx, ky]) => {
        if (lefts[i] + kx > lo && lefts[i] + kx < hi) y = Math.min(y, ky + lift[i])
      })
      if (y < top) {
        top = y
        who = i
      }
    })
    return { top, who }
  }

  // The full stop: its ink box's top left, in em, and how it moves.
  let mode: 'home' | 'free' | 'homing' = 'home'
  let x = home.x
  let y = home.y
  let vx = 0
  let vy = 0
  let grounded = true
  let on = -1 // what it stands on: a letter, or -1 for the baseline
  let idle = 0
  let launch = 0 // seconds left of a kick's start (LAUNCH)
  let launchVx = 0
  let turn = 0 // degrees
  let spin = 0 // degrees a second, in the air
  let lean = 0 // into the drag
  let squash = 0 // on landing (less than 0 stretches it)
  let squashV = 0
  let wobble = 0 // a shrug when the pointer comes over it
  let wobbleV = 0
  let holding = false
  let grab: { id: number; sx: number; sy: number; dx: number; dy: number } | null = null
  const aim = { x: 0, y: 0 }
  let flight: { x0: number; y0: number; peak: number; split: number; t: number; time: number; turn0: number; turn1: number } | null = null

  // What it says: a hint, then the kicks in a row.
  let away = false
  let told = false
  let kicked = false
  let streak = 0
  let best = recall()
  say(LOOSE)
  const leave = () => {
    if (away) return
    away = true
    say(AWAY)
  }
  const endStreak = () => {
    const record = streak > best
    if (record) {
      best = streak
      keep(best)
    }
    say(record && streak > 1 ? `Kicks in a row: ${streak}. New best!` : `Kicks in a row: ${streak}. Best: ${best}.`)
    streak = 0
  }

  // A letter the full stop comes down on hard gives under it; one it flies into side on rocks on its foot.
  const hopping = letters.map(() => false)
  const thud = (i: number, speed: number) => {
    if (hopping[i]) return
    const s = Math.min(1, speed / 12)
    gsap
      .timeline()
      .to(letters[i], { scaleX: 1 + 0.05 * s, scaleY: 1 - 0.08 * s, duration: 0.06, ease: 'power1.out', overwrite: 'auto' })
      .to(letters[i], { scaleX: 1, scaleY: 1, duration: 0.5, ease: 'elastic.out(1, 0.45)' })
  }
  const rock = (i: number, dir: number, speed: number) => {
    if (hopping[i]) return
    const s = Math.min(1, speed / 12)
    gsap
      .timeline()
      .to(letters[i], { rotation: dir * 4 * s, duration: 0.08, ease: 'power1.out', overwrite: 'auto' })
      .to(letters[i], { rotation: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' })
  }

  const land = (speed: number, who: number) => {
    if (streak) endStreak()
    if (speed > 1.1) {
      vy = -speed * KEEP
      vx *= 0.9
      squash = Math.min(0.32, speed * 0.03)
      squashV = 0
      if (who >= 0 && speed > 4) thud(who, speed)
      grounded = false
    } else {
      vy = 0
      grounded = true
    }
  }

  // One small step of the fall, the bounces and the drag.
  const step = (h: number) => {
    if (holding) {
      vx += (PULL * PULL * (aim.x - x) - PULL_DAMP * vx) * h
      vy += (PULL * PULL * (aim.y - y) - PULL_DAMP * vy) * h
    } else {
      vy += FALL * h
      if (grounded) {
        vx *= Math.exp(-GRIP * h)
        // Held up on one side only, it slides off the other way, the harder the further that side drops away. Near a
        // balance the push fades out, so in a notch narrower than it is (the v's) it comes to rest where both sides
        // hold it up: a full push there turns over every step and rocks it in place for good, never still.
        const mid = x + INK.w / 2
        const l = under(x, mid).top
        const r = under(mid, x + INK.w).top
        if (Math.abs(r - l) > 0.012) vx += TIP * clamp((r - l) / 0.05, -1, 1) * h
      }
    }
    const speed = Math.hypot(vx, vy)
    if (speed > TOP_SPEED) {
      vx *= TOP_SPEED / speed
      vy *= TOP_SPEED / speed
    }

    // Across: the play area's sides, then a letter's side, unless that is low enough to ride up.
    let nx = x + vx * h
    if (nx < walls.left) {
      nx = walls.left
      vx = Math.abs(vx) * KEEP_WALL
    } else if (nx + INK.w > walls.right) {
      nx = walls.right - INK.w
      vx = -Math.abs(vx) * KEEP_WALL
    }
    const ahead = under(nx, nx + INK.w)
    if (y + INK.h > ahead.top + RIDE) {
      if (ahead.who >= 0 && Math.abs(vx) > 3) rock(ahead.who, Math.sign(vx), Math.abs(vx))
      // In the hand it stops against the letter rather than buzz off it.
      vx = holding ? 0 : -vx * KEEP
      nx = x
    } else if (y + INK.h > ahead.top) {
      y = ahead.top - INK.h
    }
    x = nx

    // Up and down: the play area's top, then whatever is under it.
    let ny = y + vy * h
    if (ny < walls.top) {
      ny = walls.top
      vy = Math.abs(vy) * KEEP_WALL
    }
    const below = under(x, x + INK.w)
    if (ny + INK.h >= below.top) {
      ny = below.top - INK.h
      on = below.who
      if (holding) {
        if (below.who >= 0 && vy > 6) thud(below.who, vy)
        vy = Math.min(vy, 0)
        grounded = true
      } else if (vy > 0) {
        land(vy, below.who)
      } else {
        grounded = true
      }
    } else {
      grounded = false
    }
    y = ny
  }

  const settle = () => {
    x = home.x
    y = home.y
    vx = 0
    vy = 0
    spin = 0
    turn = 0 // a half turn shows the same block
    mode = 'home'
    flight = null
    grounded = true
    on = -1
    idle = 0
    if (away && !told && !kicked) {
      told = true
      say(TOLD)
    }
  }

  // Home in one hop, high enough to clear the letters on the way, turning over once in the air.
  const flyHome = () => {
    const run = Math.abs(home.x - x)
    const clear = under(Math.min(x, home.x), Math.max(x, home.x) + INK.w).top - INK.h
    const peak = Math.min(y, home.y, clear) - (0.22 + 0.1 * Math.min(4, run))
    // Rising and falling under the one pull, it takes time in proportion to the root of each height.
    const up = Math.sqrt(y - peak)
    const down = Math.sqrt(home.y - peak)
    const dir = home.x >= x ? 1 : -1
    flight = {
      x0: x,
      y0: y,
      peak,
      split: up / (up + down),
      t: 0,
      time: 0.5 + 0.1 * Math.min(4, run),
      turn0: turn,
      turn1: Math.round((turn + 360 * dir) / 360) * 360,
    }
    mode = 'homing'
    idle = 0
  }

  const simulate = (dt: number) => {
    if (launch > 0) {
      launch = Math.max(0, launch - dt)
      vx = launchVx * (1 - launch / LAUNCH)
    }
    const n = Math.min(40, Math.max(holding ? 2 : 1, Math.ceil((Math.hypot(vx, vy) * dt) / 0.03)))
    for (let i = 0; i < n; i++) step(dt / n)
    // It turns with its speed across while it flies, and settles flat on whatever it lands on.
    if (grounded || holding) {
      turn += (Math.round(turn / 180) * 180 - turn) * (1 - Math.exp(-14 * dt))
      spin = 0
    } else {
      spin += (vx * 140 - spin) * (1 - Math.exp(-6 * dt))
      turn += spin * dt
    }
    const still = grounded && !holding && Math.abs(vx) < 0.05 && Math.abs(vy) < 0.05
    idle = still ? idle + dt : 0
    if (still && Math.hypot(x - home.x, y - home.y) < 0.012) settle()
    else if (idle > WAIT) flyHome()
  }

  const homing = (dt: number) => {
    if (!flight) return
    const f = flight
    f.t = Math.min(f.time, f.t + dt)
    const p = f.t / f.time
    const px = x
    const py = y
    x = f.x0 + (home.x - f.x0) * sine(p)
    y =
      p < f.split
        ? f.peak + (f.y0 - f.peak) * Math.pow(1 - p / f.split, 2)
        : f.peak + (home.y - f.peak) * Math.pow((p - f.split) / (1 - f.split), 2)
    turn = f.turn0 + (f.turn1 - f.turn0) * sine(p)
    // Kept, so a tap in the air carries on from here.
    vx = (x - px) / dt
    vy = (y - py) / dt
    if (p >= 1) {
      squash = Math.min(0.32, Math.max(0, vy) * 0.03)
      squashV = 0
      settle()
    }
  }

  const springs = (dt: number) => {
    squashV += (-420 * squash - 15 * squashV) * dt
    squash += squashV * dt
    wobbleV += (-300 * wobble - 8 * wobbleV) * dt
    wobble += wobbleV * dt
    lean += ((holding ? clamp(vx * 3, -25, 25) : 0) - lean) * (1 - Math.exp(-12 * dt))
  }
  const quiet = () =>
    Math.abs(squash) < 0.002 &&
    Math.abs(squashV) < 0.05 &&
    Math.abs(wobble) < 0.05 &&
    Math.abs(wobbleV) < 0.5 &&
    Math.abs(lean) < 0.05

  // Turned and squashed about the ink's middle; a squash would lift its foot, so it goes down by as much.
  const paint = () => {
    const dx = x - home.x
    const dy = y - home.y + (squash * INK.h) / 2
    dot.style.transform =
      `translate(${dx.toFixed(4)}em, ${dy.toFixed(4)}em) rotate(${(turn + wobble + lean).toFixed(2)}deg) ` +
      `scale(${(1 + squash * 0.7).toFixed(4)}, ${(1 - squash).toFixed(4)})`
  }

  let ticking = false
  // Home and still: back to the name's own full stop, untransformed.
  const sleep = () => {
    ticking = false
    gsap.ticker.remove(tick)
    squash = squashV = wobble = wobbleV = lean = 0
    dot.style.transform = ''
    dot.style.willChange = ''
  }
  const tick = (_time: number, ms: number) => {
    const dt = Math.min(ms / 1000, 1 / 30) || 1 / 60
    readLift()
    if (mode === 'free') simulate(dt)
    else if (mode === 'homing') homing(dt)
    springs(dt)
    if (mode === 'home' && quiet()) sleep()
    else paint()
  }
  const wake = () => {
    if (ticking) return
    ticking = true
    dot.style.willChange = 'transform'
    gsap.ticker.add(tick)
  }

  const kick = (px: number, fromRest: boolean) => {
    // Struck off its middle, it goes the other way.
    const off = clamp((x + INK.w / 2 - px) / 0.2, -1, 1)
    if (fromRest) {
      // Mostly toward the room: from home, at the end of the name, that is back over the letters. Its speed across
      // comes on over its first moments, so it is up out of where it stood before it goes over what stands beside
      // it (at home, the R) rather than into that letter's side.
      const room = x + INK.w / 2 > (walls.left + walls.right) / 2 ? -1 : 1
      launchVx = off * 1.2 + room * (0.8 + Math.random() * 1.6)
      launch = LAUNCH
      vx = 0
    } else {
      launch = 0
      vx = vx * 0.35 + off * 2.4 + (Math.random() - 0.5) * 0.6
    }
    vy = -KICK * (0.92 + Math.random() * 0.16)
    spin = (launch ? launchVx : vx) * 140
    squash = -0.1
    squashV = 0
    grounded = false
    idle = 0
    flight = null
    mode = 'free'
    wake()
  }

  // A letter hopping under the full stop throws it up.
  const fling = (i: number) => {
    if (mode !== 'free' || holding || !grounded || on !== i) return
    vy = -(5 + Math.random() * 1.5)
    vx += (Math.random() - 0.5) * 2.4
    launch = 0
    spin = vx * 140
    grounded = false
    idle = 0
    wake()
  }

  // A hop: down into a crouch, up, a stretch, and a squash where it lands that wobbles out. About its foot.
  const hop = (i: number) => {
    if (hopping[i]) return
    hopping[i] = true
    const char = letters[i]
    gsap
      .timeline({ onComplete: () => void (hopping[i] = false) })
      .to(char, { scaleX: 1.06, scaleY: 0.9, rotation: 0, duration: 0.07, ease: 'power1.out', overwrite: 'auto' })
      .call(() => fling(i))
      .to(char, { yPercent: -19, duration: 0.24, ease: 'power1.out' }, 0.07)
      .to(char, { scaleX: 0.96, scaleY: 1.06, duration: 0.1, ease: 'power1.out' }, 0.07)
      .to(char, { scaleX: 1, scaleY: 1, duration: 0.14, ease: 'sine.inOut' }, 0.17)
      .to(char, { yPercent: 0, duration: 0.22, ease: 'power1.in' }, 0.31)
      .to(char, { scaleX: 0.97, scaleY: 1.04, duration: 0.22, ease: 'power1.in' }, 0.31)
      .to(char, { scaleX: 1.07, scaleY: 0.92, duration: 0.07, ease: 'power1.out' }, 0.53)
      .to(char, { scaleX: 1, scaleY: 1, duration: 0.55, ease: 'elastic.out(1, 0.5)' }, 0.6)
    if (mode !== 'home') wake()
  }

  const onOver = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const i = letters.indexOf(e.target as HTMLElement)
    if (i >= 0) hop(i)
  }
  const onTap = (e: MouseEvent) => {
    const i = letters.indexOf(e.target as HTMLElement)
    if (i >= 0) hop(i)
  }
  // A shrug when the pointer comes over it at home: it is loose.
  const onEnter = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || mode !== 'home' || grab) return
    wobbleV += 320
    wake()
  }
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    measure()
    const p = at(e)
    // In the air: kicked up again, and counted.
    if (mode === 'homing' || (mode === 'free' && !grounded && !holding)) {
      kick(p.x, false)
      kicked = true
      streak += 1
      say(`Kicks in a row: ${streak}`)
      return
    }
    grab = { id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: p.x - x, dy: p.y - y }
    dot.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent) => {
    if (!grab || e.pointerId !== grab.id) return
    if (!holding) {
      if (Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) < 6) return
      holding = true
      mode = 'free'
      flight = null
      launch = 0
      grounded = false
      idle = 0
      document.documentElement.classList.add('holding-stop')
      leave()
      wake()
    }
    const p = at(e)
    aim.x = clamp(p.x - grab.dx, walls.left, walls.right - INK.w)
    aim.y = clamp(p.y - grab.dy, walls.top, BASE - INK.h)
  }
  // Let go, it flies on at the hand's speed; tapped, it jumps.
  const onUp = (e: PointerEvent) => {
    if (!grab || e.pointerId !== grab.id) return
    grab = null
    if (holding) {
      holding = false
      document.documentElement.classList.remove('holding-stop')
    } else if (e.type === 'pointerup') {
      kick(at(e).x, true)
      leave()
    }
  }

  // The play area's size changes its sides and the name's size, not where things are in em.
  const resize = new ResizeObserver(() => {
    measure()
    x = clamp(x, walls.left, walls.right - INK.w)
  })
  resize.observe(area)

  gsap.set(letters, { transformOrigin: '50% 85.5%' })
  dot.style.transformOrigin = `${INK.x + INK.w / 2}em ${INK.y + INK.h / 2}em`
  dot.classList.add('loose-stop')
  name.addEventListener('pointerover', onOver)
  name.addEventListener('click', onTap)
  dot.addEventListener('pointerenter', onEnter)
  dot.addEventListener('pointerdown', onDown)
  dot.addEventListener('pointermove', onMove)
  dot.addEventListener('pointerup', onUp)
  dot.addEventListener('pointercancel', onUp)
  dot.addEventListener('lostpointercapture', onUp)

  // As the hint comes up, the full stop gives a little jump where it stands.
  const nudge = gsap.delayedCall(0.35, () => {
    if (mode !== 'home' || grab) return
    mode = 'free'
    vy = -2.6
    grounded = false
    wobbleV = 200
    wake()
  })

  return () => {
    nudge.kill()
    gsap.ticker.remove(tick)
    resize.disconnect()
    gsap.killTweensOf(letters)
    name.removeEventListener('pointerover', onOver)
    name.removeEventListener('click', onTap)
    dot.removeEventListener('pointerenter', onEnter)
    dot.removeEventListener('pointerdown', onDown)
    dot.removeEventListener('pointermove', onMove)
    dot.removeEventListener('pointerup', onUp)
    dot.removeEventListener('pointercancel', onUp)
    dot.removeEventListener('lostpointercapture', onUp)
    document.documentElement.classList.remove('holding-stop')
    dot.classList.remove('loose-stop')
    dot.style.transform = ''
    dot.style.willChange = ''
  }
}
