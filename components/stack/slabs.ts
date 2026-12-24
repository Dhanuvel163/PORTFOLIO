import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/*
  Slab models for "The Stack". Each slab reads as a piece of hardware:
  a machined aluminium chassis with a parting seam, a raised black glass panel
  set in a bezel and etched with the layer's own pattern, layer-specific parts
  on top, and a front face with a vent grille, status lights and a light bar.

  Everything that reacts to the active layer is collected in `Slab.lit` and
  `Slab.chassis`, so the scene only has to set one number per slab.
*/

export const SLAB = { w: 3.2, h: 0.28, d: 2.2 }
const TOP = SLAB.h / 2 // chassis top surface
const BEZEL_H = 0.022
export const GLASS_Y = TOP + BEZEL_H + 0.0008
export const GLASS = { w: SLAB.w - 0.22, d: SLAB.d - 0.22 }

export const PALETTE = {
  graphite: new THREE.Color('#2b2833'),
  violet: new THREE.Color('#8a2be2'),
  etch: new THREE.Color('#d9c6ff'),
  ledDim: new THREE.Color('#3d3650'),
  ledOn: new THREE.Color('#e2ccff'),
}

export type Slab = {
  group: THREE.Group
  chassis: THREE.MeshPhysicalMaterial
  /** emissive materials that brighten when the layer is active; `tint` also recolours their base */
  lit: { material: THREE.MeshPhysicalMaterial; rest: number; on: number; tint?: { rest: THREE.Color; on: THREE.Color } }[]
  led: THREE.MeshBasicMaterial
  /** canvas textures, so the scene can upload them to the GPU ahead of the first frame */
  textures: THREE.Texture[]
  /** redraw canvas textures, used once the display font has loaded */
  redraw: () => void
}

/* ---------- small helpers ---------- */

function seeded(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Flat rounded rectangle lying in XZ, facing up, with UVs normalised to its own bounds. */
export function roundedPlane(w: number, d: number, r: number) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -d / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + d - r)
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d)
  s.lineTo(x + r, y + d)
  s.quadraticCurveTo(x, y + d, x, y + d - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  const g = new THREE.ShapeGeometry(s, 10)
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + d / 2) / d)
  g.rotateX(-Math.PI / 2) // shape +y becomes the back (-z), matching the canvas top
  return g
}

/**
 * `deck`: one of the layer's own parts standing on its glass (the stack's close sinks the base's into it).
 * `trim`: the layer's own hardware, which the close tucks away when two layers become a laptop: the parting
 * seam, the top (bezel and glass), and the front face's vents and lights with the side ports.
 */
type Trim = 'seam' | 'top' | 'face'
type Part = { geometry: THREE.BufferGeometry; material: THREE.Material; matrix: THREE.Matrix4; deck: boolean; trim?: Trim }

/**
 * Bakes parts that share a material into one geometry, each with its transform applied, in order.
 * The result is value for value what cloning each part, calling applyMatrix4 and mergeGeometries
 * gives (same arithmetic, same layout), without the per-part copies: cloning a RoundedBoxGeometry
 * builds a whole default box first, and slabs have dozens of them. If the set mixes indexed and
 * non-indexed geometry, indexed parts are expanded to plain triangles, as mergeGeometries requires.
 */
function bakeParts(parts: Part[]) {
  const expand = parts.some((p) => p.geometry.index === null)
  const names = Object.keys(parts[0].geometry.attributes)
  const sizes = names.map((name) => parts[0].geometry.attributes[name].itemSize)
  const counts = parts.map(({ geometry: g }) => (expand && g.index ? g.index.count : g.attributes.position.count))
  const total = counts.reduce((a, b) => a + b, 0)
  const arrays = sizes.map((size) => new Float32Array(total * size))
  const index: number[] = []
  const normalMatrix = new THREE.Matrix3()
  let base = 0
  parts.forEach(({ geometry: g, matrix }, k) => {
    const e = matrix.elements
    const n = normalMatrix.getNormalMatrix(matrix).elements
    const order = expand && g.index ? g.index.array : null
    names.forEach((name, a) => {
      const src = g.attributes[name].array
      const size = sizes[a]
      const dst = arrays[a]
      for (let i = 0; i < counts[k]; i++) {
        const s = (order ? order[i] : i) * size
        const d = (base + i) * size
        if (name === 'position') {
          // as Vector3.applyMatrix4
          const x = src[s]
          const y = src[s + 1]
          const z = src[s + 2]
          const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15])
          dst[d] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w
          dst[d + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w
          dst[d + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w
        } else if (name === 'normal') {
          // as Vector3.applyNormalMatrix
          const x = src[s]
          const y = src[s + 1]
          const z = src[s + 2]
          const nx = n[0] * x + n[3] * y + n[6] * z
          const ny = n[1] * x + n[4] * y + n[7] * z
          const nz = n[2] * x + n[5] * y + n[8] * z
          const inv = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
          dst[d] = nx * inv
          dst[d + 1] = ny * inv
          dst[d + 2] = nz * inv
        } else {
          for (let c = 0; c < size; c++) dst[d + c] = src[s + c]
        }
      }
    })
    if (!expand) for (let i = 0; i < g.index!.count; i++) index.push(g.index!.array[i] + base)
    base += counts[k]
  })
  const merged = new THREE.BufferGeometry()
  names.forEach((name, a) => merged.setAttribute(name, new THREE.BufferAttribute(arrays[a], sizes[a])))
  if (!expand) merged.setIndex(index)
  return merged
}

export function canvasTexture(w: number, h: number, maxAniso: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = maxAniso
  return { ctx, tex }
}

/** The page's display face (Archivo), for the engraved labels and the laptop's boot logo. */
export function displayFont() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim()
  return v || 'ui-sans-serif, system-ui, sans-serif'
}

/** The page's text face (Geist), for interface text drawn into textures. */
export function bodyFont() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--font-body').trim()
  return v || 'ui-sans-serif, system-ui, sans-serif'
}

/** True when the display font is already loaded, so engraved labels drawn now are final. */
export function labelFontLoaded() {
  // Only the first family matters: the fallback face after it is never loaded once the real font is in.
  const primary = displayFont().split(',')[0].trim()
  try {
    return document.fonts?.check(`700 30px ${primary}`) ?? true
  } catch {
    return false
  }
}

/* ---------- etched glass patterns, white on black (used as emissive maps) ---------- */

const GLASS_PX = { w: 1024, h: Math.round((1024 * GLASS.d) / GLASS.w) }

function etchFrame(ctx: CanvasRenderingContext2D, label: string, w: number, h: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  // Round ends on the ticks and corner marks. The glass used to be drawn twice, and the second
  // pass inherited round ends from the pattern; this keeps that look with a single pass.
  ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(16, 16, w - 32, h - 32, 34)
  ctx.stroke()

  // corner registration marks
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 3
  const m = 40
  const L = 26
  for (const [cx, cy, sx, sy] of [
    [m, m, 1, 1],
    [w - m, m, -1, 1],
    [m, h - m, 1, -1],
    [w - m, h - m, -1, -1],
  ]) {
    ctx.beginPath()
    ctx.moveTo(cx, cy + L * sy)
    ctx.lineTo(cx, cy)
    ctx.lineTo(cx + L * sx, cy)
    ctx.stroke()
  }

  // fine ruler ticks along the back edge
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.lineWidth = 1.5
  for (let x = 120; x <= w - 120; x += 12) {
    const tall = (x - 120) % 96 === 0
    ctx.beginPath()
    ctx.moveTo(x, 34)
    ctx.lineTo(x, tall ? 54 : 44)
    ctx.stroke()
  }

  // engraved layer name, front-left
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.font = `700 30px ${displayFont()}`
  ctx.letterSpacing = '6px'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(label.toUpperCase(), 64, h - 58)
  ctx.letterSpacing = '0px'
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.beginPath()
  ctx.arc(48, h - 68, 5, 0, Math.PI * 2)
  ctx.fill()
}

function etchPattern(ctx: CanvasRenderingContext2D, index: number, w: number, h: number) {
  const rnd = seeded(index * 977 + 13)
  ctx.lineCap = 'round'
  switch (index) {
    case 0: {
      // Interface: layout grid with column guides
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      for (let x = 72; x < w - 60; x += 28) for (let y = 80; y < h - 110; y += 28) {
        ctx.beginPath()
        ctx.arc(x, y, 1.6, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'
      ctx.lineWidth = 1.5
      for (let i = 1; i < 12; i++) {
        const x = 64 + ((w - 128) / 12) * i
        ctx.beginPath()
        ctx.moveTo(x, 70)
        ctx.lineTo(x, h - 120)
        ctx.stroke()
      }
      break
    }
    case 1: {
      // Intelligence: circuit traces running out from the chip
      const cx = w / 2
      const cy = h / 2 - 10
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = 2.5
      for (let i = 0; i < 34; i++) {
        const side = i % 4
        const t = (Math.floor(i / 4) + 0.5) / 9
        let x = side < 2 ? cx - 150 + 300 * t : side === 2 ? cx - 150 : cx + 150
        let y = side === 0 ? cy - 150 : side === 1 ? cy + 150 : cy - 150 + 300 * t
        ctx.beginPath()
        ctx.moveTo(x, y)
        const len1 = 30 + rnd() * 80
        if (side === 0) y -= len1
        else if (side === 1) y += len1
        else if (side === 2) x -= len1
        else x += len1
        ctx.lineTo(x, y)
        // 45 degree dogleg, then run to a pad
        const diag = 20 + rnd() * 40
        const dir = rnd() > 0.5 ? 1 : -1
        if (side < 2) {
          x += diag * dir
          y += side === 0 ? -diag : diag
        } else {
          y += diag * dir
          x += side === 2 ? -diag : diag
        }
        ctx.lineTo(x, y)
        const len2 = 40 + rnd() * 140
        if (side === 0) y -= len2
        else if (side === 1) y += len2
        else if (side === 2) x -= len2
        else x += len2
        x = Math.min(w - 70, Math.max(70, x))
        y = Math.min(h - 120, Math.max(70, y))
        ctx.lineTo(x, y)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, 6, 0, Math.PI * 2)
        ctx.fill()
      }
      break
    }
    case 2: {
      // Services: rack rails and vent slits
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'
      ctx.lineWidth = 2
      for (let i = 0; i < 6; i++) {
        const y = 92 + i * ((h - 230) / 5)
        ctx.beginPath()
        ctx.moveTo(70, y)
        ctx.lineTo(w - 70, y)
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      for (let i = 0; i < 9; i++) ctx.fillRect(w - 150 + (i % 3) * 22, 110 + Math.floor(i / 3) * 140, 10, 90)
      break
    }
    case 3: {
      // Data: a table grid with a few filled cells
      const top = 80
      const rows = 9
      const cols = 8
      const rh = (h - 200) / rows
      const cw = (w - 140) / cols
      ctx.fillStyle = 'rgba(255,255,255,0.13)'
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (rnd() > 0.82) ctx.fillRect(70 + c * cw + 2, top + r * rh + 2, cw - 4, rh - 4)
      ctx.strokeStyle = 'rgba(255,255,255,0.26)'
      ctx.lineWidth = 1.5
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath()
        ctx.moveTo(70, top + r * rh)
        ctx.lineTo(w - 70, top + r * rh)
        ctx.stroke()
      }
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'
      ctx.beginPath()
      ctx.moveTo(70 + cw * 2, top)
      ctx.lineTo(70 + cw * 2, top + rows * rh)
      ctx.stroke()
      break
    }
    default: {
      // Infrastructure: dot matrix with a few live regions
      for (let x = 70; x < w - 60; x += 24) for (let y = 78; y < h - 110; y += 24) {
        const hot = rnd() > 0.93
        ctx.fillStyle = hot ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.2)'
        ctx.beginPath()
        ctx.arc(x, y, hot ? 3 : 1.7, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'
      ctx.lineWidth = 2
      for (const [px, py] of [
        [w * 0.22, h * 0.32],
        [w * 0.62, h * 0.58],
        [w * 0.84, h * 0.26],
      ]) {
        for (const r of [10, 26, 44]) {
          ctx.globalAlpha = 1 - r / 60
          ctx.beginPath()
          ctx.arc(px, py, r, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
    }
  }
}

/** Tiny UI wireframes for the three Interface screens. */
function drawScreen(ctx: CanvasRenderingContext2D, variant: number, w: number, h: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  const line = (x: number, y: number, len: number, a = 0.6, t = 8) => {
    ctx.fillStyle = `rgba(255,255,255,${a})`
    ctx.beginPath()
    ctx.roundRect(x, y, len, t, t / 2)
    ctx.fill()
  }
  // window chrome
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.arc(26 + i * 20, 24, 5, 0, Math.PI * 2)
    ctx.fill()
  }
  line(110, 19, w - 140, 0.18, 10)
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'
  ctx.lineWidth = 2
  ctx.strokeRect(10, 46, w - 20, 0.01)
  if (variant === 0) {
    // landing page: headline, copy, button, image block
    line(30, 78, 220, 0.95, 18)
    line(30, 108, 170, 0.95, 18)
    line(30, 146, 200, 0.4)
    line(30, 162, 160, 0.4)
    line(30, 194, 96, 0.9, 26)
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'
    ctx.strokeRect(290, 74, w - 320, 150)
    ctx.beginPath()
    ctx.moveTo(290, 224)
    ctx.lineTo(360, 160)
    ctx.lineTo(410, 200)
    ctx.lineTo(460, 140)
    ctx.lineTo(w - 30, 224)
    ctx.stroke()
  } else if (variant === 1) {
    // dashboard: chart bars and a line
    for (let i = 0; i < 9; i++) {
      const bh = 30 + ((i * 37) % 110)
      line(36 + i * 48, 240 - bh, 26, 0.75, bh)
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'
    ctx.lineWidth = 3
    ctx.beginPath()
    for (let i = 0; i < 9; i++) ctx.lineTo(49 + i * 48, 110 - Math.sin(i * 0.9) * 34)
    ctx.stroke()
  } else {
    // mobile app: phone frame with a list
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(w / 2 - 70, 60, 140, 200, 18)
    ctx.stroke()
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)'
      ctx.beginPath()
      ctx.arc(w / 2 - 44, 92 + i * 34, 9, 0, Math.PI * 2)
      ctx.fill()
      line(w / 2 - 26, 86 + i * 34, 76 - (i % 2) * 20, 0.5)
    }
  }
}

/** Fine die pattern for the Intelligence chip. */
function drawDie(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  const rnd = seeded(71)
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
    ctx.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.7})`
    ctx.fillRect(16 + x * 30, 16 + y * 30, 24, 24)
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 3
  ctx.strokeRect(6, 6, w - 12, h - 12)
}

/* ---------- materials ---------- */

function makeMaterials() {
  return {
    bezel: new THREE.MeshPhysicalMaterial({ color: '#0d0c12', metalness: 0.6, roughness: 0.35 }),
    seam: new THREE.MeshStandardMaterial({ color: '#08070b', metalness: 0.2, roughness: 0.8 }),
    part: new THREE.MeshPhysicalMaterial({ color: '#1b1922', metalness: 0.85, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
    brushed: new THREE.MeshPhysicalMaterial({ color: '#8e8a99', metalness: 1, roughness: 0.28 }),
    slot: new THREE.MeshStandardMaterial({ color: '#050407', roughness: 0.9 }),
    cable: new THREE.MeshPhysicalMaterial({ color: '#16141c', roughness: 0.45, clearcoat: 0.8 }),
  }
}
export type SharedMaterials = ReturnType<typeof makeMaterials>

export function litMaterial(map: THREE.Texture, color = '#06050a') {
  // Black glass: keep the studio reflection low so it reads deep, not silver.
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.16,
    metalness: 0,
    envMapIntensity: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    emissive: PALETTE.etch.clone(),
    emissiveMap: map,
    emissiveIntensity: 0.2,
  })
}

/* ---------- builder ---------- */

export function createStackKit(renderer: THREE.WebGLRenderer, layerNames: readonly string[]) {
  const aniso = renderer.capabilities.getMaxAnisotropy()
  const shared = makeMaterials()
  const disposables: { dispose: () => void }[] = Object.values(shared)

  const geo = {
    body: new RoundedBoxGeometry(SLAB.w, SLAB.h, SLAB.d, 5, 0.1),
    seam: new RoundedBoxGeometry(SLAB.w + 0.012, 0.014, SLAB.d + 0.012, 4, 0.006),
    bezel: new RoundedBoxGeometry(GLASS.w + 0.06, BEZEL_H * 2, GLASS.d + 0.06, 3, BEZEL_H * 0.98),
    glass: roundedPlane(GLASS.w, GLASS.d, 0.07),
    ledBar: new RoundedBoxGeometry(1.5, 0.035, 0.02, 2, 0.008),
    statusDot: new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16).rotateX(Math.PI / 2),
    vent: new RoundedBoxGeometry(0.03, 0.12, 0.02, 2, 0.008),
    port: new RoundedBoxGeometry(0.02, 0.07, 0.22, 2, 0.008),
  }
  disposables.push(...Object.values(geo))

  const build = (index: number): Slab => {
    const group = new THREE.Group()
    const chassis = new THREE.MeshPhysicalMaterial({
      color: PALETTE.graphite.clone(),
      metalness: 0.88,
      roughness: 0.3,
      clearcoat: 0.35,
      clearcoatRoughness: 0.3,
    })
    const led = new THREE.MeshBasicMaterial({ color: PALETTE.ledDim.clone(), toneMapped: false })
    disposables.push(chassis, led)
    const lit: Slab['lit'] = []
    const textures: THREE.Texture[] = []
    const redrawers: (() => void)[] = []
    // Parts are collected here and merged per material once the slab is complete (see the end of
    // build): one draw call per material instead of one per vent, pin or port. Same triangles, same
    // materials, so the slab renders the same, at a fraction of the per-frame cost.
    const parts: Part[] = []
    let onDeck = false
    let trim: Trim | undefined
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rotY = 0) => {
      parts.push({ geometry: g, material: m, matrix: new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z), deck: onDeck, trim })
    }

    // chassis, parting seam, bezel and etched glass
    add(geo.body, chassis)
    trim = 'seam'
    add(geo.seam, shared.seam, 0, -0.02, 0)
    trim = 'top'
    add(geo.bezel, shared.bezel, 0, TOP, 0)
    const glassTex = canvasTexture(GLASS_PX.w, GLASS_PX.h, aniso)
    textures.push(glassTex.tex)
    const drawGlass = () => {
      etchFrame(glassTex.ctx, layerNames[index], GLASS_PX.w, GLASS_PX.h)
      etchPattern(glassTex.ctx, index, GLASS_PX.w, GLASS_PX.h)
      glassTex.tex.needsUpdate = true
    }
    drawGlass()
    redrawers.push(drawGlass)
    const glassMat = litMaterial(glassTex.tex)
    // The glass top turns violet with the chassis, so the whole face of the active layer lights up.
    lit.push({
      material: glassMat,
      rest: 0.32,
      on: 1.1,
      tint: { rest: new THREE.Color('#06050a'), on: new THREE.Color('#6a1bd0') },
    })
    disposables.push(glassTex.tex, glassMat)
    add(geo.glass, glassMat, 0, GLASS_Y, 0)

    // front face: vent grille, status lights, light bar
    trim = 'face'
    const front = SLAB.d / 2 + 0.006
    for (let i = 0; i < 9; i++) add(geo.vent, shared.slot, -1.32 + i * 0.07, 0.01, front)
    for (let i = 0; i < 3; i++) add(geo.statusDot, led, -0.6 + i * 0.09, 0.01, front)
    add(geo.ledBar, led, 0.62, 0.01, front)
    // side ports on the left face (the side the camera sees)
    for (let i = 0; i < 2; i++) add(geo.port, shared.slot, -SLAB.w / 2 - 0.006, 0.01, -0.35 + i * 0.36)

    trim = undefined
    const deck = GLASS_Y + 0.001
    onDeck = true
    switch (index) {
      case 0: {
        // Interface: three raised screens showing UI wireframes
        const frame = new RoundedBoxGeometry(0.86, 0.05, 0.62, 3, 0.02)
        const face = roundedPlane(0.8, 0.56, 0.03)
        disposables.push(frame, face)
        ;[-0.95, 0, 0.95].forEach((x, v) => {
          add(frame, shared.part, x, deck + 0.025, -0.12)
          const t = canvasTexture(512, 360, aniso)
          textures.push(t.tex)
          drawScreen(t.ctx, v, 512, 360)
          t.tex.needsUpdate = true
          const m = litMaterial(t.tex, '#050409')
          lit.push({ material: m, rest: 0.35, on: 1.6, tint: { rest: new THREE.Color('#050409'), on: new THREE.Color('#2a0a5c') } })
          disposables.push(t.tex, m)
          add(face, m, x, deck + 0.0505, -0.12)
        })
        break
      }
      case 1: {
        // Intelligence: a processor with pins and a lit die
        const pkg = new RoundedBoxGeometry(0.86, 0.06, 0.86, 3, 0.02)
        const lid = new RoundedBoxGeometry(0.6, 0.025, 0.6, 3, 0.01)
        const die = roundedPlane(0.5, 0.5, 0.02)
        const pin = new RoundedBoxGeometry(0.035, 0.018, 0.1, 2, 0.006)
        disposables.push(pkg, lid, die, pin)
        add(pkg, shared.part, 0, deck + 0.03, -0.05)
        add(lid, shared.brushed, 0, deck + 0.072, -0.05)
        const t = canvasTexture(256, 256, aniso)
        textures.push(t.tex)
        drawDie(t.ctx, 256, 256)
        t.tex.needsUpdate = true
        const m = litMaterial(t.tex, '#060509')
        lit.push({ material: m, rest: 0.3, on: 1.8 })
        disposables.push(t.tex, m)
        add(die, m, 0, deck + 0.0848, -0.05)
        for (let i = 0; i < 9; i++) {
          const o = -0.36 + i * 0.09
          add(pin, shared.brushed, o, deck + 0.009, -0.05 - 0.48)
          add(pin, shared.brushed, o, deck + 0.009, -0.05 + 0.48)
          add(pin, shared.brushed, -0.48, deck + 0.009, -0.05 + o, Math.PI / 2)
          add(pin, shared.brushed, 0.48, deck + 0.009, -0.05 + o, Math.PI / 2)
        }
        break
      }
      case 2: {
        // Services: server blades, each with a status light and a handle
        const blade = new RoundedBoxGeometry(2.3, 0.07, 0.2, 3, 0.025)
        const handle = new RoundedBoxGeometry(0.06, 0.04, 0.12, 2, 0.015)
        const light = new THREE.CylinderGeometry(0.018, 0.018, 0.01, 12)
        disposables.push(blade, handle, light)
        ;[-0.62, -0.31, 0, 0.31, 0.62].forEach((z) => {
          add(blade, shared.part, -0.1, deck + 0.035, z)
          add(handle, shared.brushed, 1.12, deck + 0.05, z)
          add(light, led, 0.95, deck + 0.072, z)
          add(light, led, 0.88, deck + 0.072, z)
        })
        break
      }
      case 3: {
        // Data: three database cylinders, each a stack of platters
        const platter = new THREE.CylinderGeometry(0.3, 0.3, 0.024, 48)
        const ring = new THREE.TorusGeometry(0.3, 0.006, 6, 48).rotateX(Math.PI / 2)
        disposables.push(platter, ring)
        ;[-0.95, 0, 0.95].forEach((x) => {
          for (let k = 0; k < 3; k++) {
            add(platter, k === 2 ? shared.brushed : shared.part, x, deck + 0.012 + k * 0.03, -0.05)
            if (k < 2) add(ring, led, x, deck + 0.027 + k * 0.03, -0.05)
          }
        })
        break
      }
      default: {
        // Infrastructure: a port rack with patch cables
        const port = new RoundedBoxGeometry(0.17, 0.035, 0.13, 2, 0.01)
        const hole = new RoundedBoxGeometry(0.1, 0.01, 0.06, 2, 0.004)
        disposables.push(port, hole)
        const spots: THREE.Vector3[][] = [[], [], []]
        for (let r = 0; r < 3; r++)
          for (let c = 0; c < 8; c++) {
            const x = -1.05 + c * 0.3
            const z = -0.5 + r * 0.36
            add(port, shared.part, x, deck + 0.0175, z)
            add(hole, shared.slot, x, deck + 0.036, z)
            spots[r].push(new THREE.Vector3(x, deck + 0.04, z))
          }
        // a few cables arcing between ports
        const pairs: [THREE.Vector3, THREE.Vector3][] = [
          [spots[0][1], spots[2][4]],
          [spots[0][5], spots[1][7]],
          [spots[1][2], spots[2][6]],
        ]
        pairs.forEach(([a, b], i) => {
          const mid = a.clone().lerp(b, 0.5)
          mid.y += 0.07 + i * 0.012
          const curve = new THREE.CatmullRomCurve3([a, a.clone().setY(a.y + 0.045), mid, b.clone().setY(b.y + 0.045), b])
          const tube = new THREE.TubeGeometry(curve, 48, 0.018, 8, false)
          disposables.push(tube)
          add(tube, i === 1 ? led : shared.cable)
        })
      }
    }

    // One mesh per material. A lone part keeps its own geometry and transform; several parts are
    // baked into one geometry with their transforms applied (see bakeParts). A mesh made only of the
    // layer's own parts on its glass is marked, and so is one made only of one kind of trim, so the
    // stack's close can sink or tuck them.
    const byMaterial = new Map<THREE.Material, Part[]>()
    parts.forEach((p) => {
      const list = byMaterial.get(p.material)
      if (list) list.push(p)
      else byMaterial.set(p.material, [p])
    })
    byMaterial.forEach((list, material) => {
      let mesh: THREE.Mesh
      if (list.length === 1) {
        mesh = new THREE.Mesh(list[0].geometry, material)
        mesh.applyMatrix4(list[0].matrix)
      } else {
        const merged = bakeParts(list)
        disposables.push(merged)
        mesh = new THREE.Mesh(merged, material)
      }
      if (list.every((p) => p.deck)) mesh.userData.deck = true
      const kind = list[0].trim
      if (kind && list.every((p) => p.trim === kind)) mesh.userData.trim = kind
      group.add(mesh)
    })

    return {
      group,
      chassis,
      lit,
      led,
      textures,
      redraw: () => redrawers.forEach((r) => r()),
    }
  }

  return { build, disposables }
}

/* ---------- connectors between open layers ---------- */

export const PILLAR_SPOTS: [number, number][] = [
  [-1.42, -0.92],
  [1.42, -0.92],
  [-1.42, 0.92],
  [1.42, 0.92],
]
/** Height of the slab above its centre, including the tallest top parts. */
export const SLAB_REACH = { above: GLASS_Y + 0.1, below: SLAB.h / 2 }
