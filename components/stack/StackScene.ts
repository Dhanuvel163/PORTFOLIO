import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { stack, LAYERS, SKILLS_OPEN_END, activeLayerFloat } from '@/lib/stack'
import { createStackKit, labelFontLoaded, PALETTE, PILLAR_SPOTS, SLAB, SLAB_REACH, type Slab } from './slabs'

/*
  "The Stack": five slabs, one per layer of a product (Interface, Intelligence,
  Services, Data, Infrastructure). Modelled in code (see slabs.ts), so there is no
  model file to load. When the stack opens, light rods join the layers and beads
  of data travel up between them.

  Every frame the scene turns scroll progress (lib/stack.ts) into a target pose,
  eases the shown pose toward it, and renders. Poses are written as fractions of
  the visible half width and half height, so they hold at any screen size.

  StackScene.create builds it in short slices with the main thread handed back in
  between, and compiles every shader and uploads every texture before the first
  frame. The page stays smooth while the stack loads, and nothing stalls the first
  time the stack opens.
*/

type Pose = {
  fx: number // x as a fraction of the visible half width
  fy: number // y as a fraction of the visible half height
  scale: number
  rotY: number
  tiltX: number
  explode: number // 0 compact, 1 fully open
  sway: number // idle sway amount
}

const COMPACT_PITCH = 0.48
const FOV = 30
const CAMERA_Z = 14
const ROOM_PANEL_GAIN = 0.25
/** One rod (and one bead) per pillar spot in each gap between layers. */
const RODS = (LAYERS.length - 1) * PILLAR_SPOTS.length
/** Longest run of build work before the browser gets the main thread back. */
const SLICE_MS = 8

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function mixPose(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a
  if (t >= 1) return { ...b }
  return {
    fx: lerp(a.fx, b.fx, t),
    fy: lerp(a.fy, b.fy, t),
    scale: lerp(a.scale, b.scale, t),
    rotY: lerp(a.rotY, b.rotY, t),
    tiltX: lerp(a.tiltX, b.tiltX, t),
    explode: lerp(a.explode, b.explode, t),
    sway: lerp(a.sway, b.sway, t),
  }
}

function posesFor(mobile: boolean, fit: number) {
  if (mobile) {
    return {
      hero: { fx: 0, fy: 0.3, scale: fit, rotY: 0.62, tiltX: 0.55, explode: 0, sway: 1 },
      about: { fx: 0.2, fy: 1.9, scale: fit * 0.8, rotY: 1.9, tiltX: 0.3, explode: 0.3, sway: 0 },
      skills: { fx: 0, fy: 0.5, scale: fit * 0.8, rotY: 0.78, tiltX: 0.45, explode: 0, sway: 0 },
      contact: { fx: 0, fy: 0.5, scale: fit * 0.8, rotY: 0.62, tiltX: 0.55, explode: 0, sway: 1 },
    }
  }
  return {
    hero: { fx: 0.5, fy: 0.18, scale: 1, rotY: 0.62, tiltX: 0.5, explode: 0, sway: 1 },
    about: { fx: 0.62, fy: 0.26, scale: 0.72, rotY: 2.1, tiltX: 0.5, explode: 0.22, sway: 0.4 },
    skills: { fx: -0.3, fy: -0.04, scale: 0.94, rotY: 0.78, tiltX: 0.42, explode: 0, sway: 0 },
    contact: { fx: 0.52, fy: -0.06, scale: 1.05, rotY: 0.62, tiltX: 0.5, explode: 0, sway: 1 },
  }
}

/** Gives the main thread back to the browser (input, animation frames) and resumes in a new task. */
function nextTask() {
  const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler
  if (s?.yield) return s.yield()
  return new Promise<void>((resolve) => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => {
      channel.port1.close()
      resolve()
    }
    channel.port2.postMessage(null)
  })
}

const CANCELLED = Symbol('cancelled')

/** Splits build work into slices of about SLICE_MS, and stops it once the scene is no longer wanted. */
class Slicer {
  private start = performance.now()
  constructor(private cancelled: () => boolean) {}

  /** Ends the current slice if it has run long enough. */
  async pace() {
    if (performance.now() - this.start >= SLICE_MS) await this.wait(nextTask())
  }

  /** Waits for `work`, then carries on in a fresh slice. */
  async wait<T>(work: Promise<T>) {
    const value = await work
    if (this.cancelled()) throw CANCELLED
    this.start = performance.now()
    return value
  }
}

export class StackScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100)
  private root = new THREE.Group()
  private slabs: Slab[] = []
  private disposables: { dispose: () => void }[] = []
  private pose!: Pose
  private pointer = { x: 0, y: 0 }
  private accent: number[] = LAYERS.map(() => 0)
  private elapsed = 0
  private wasVisible = true
  private mobile = false
  private halfH = 1
  private halfW = 1
  private tags: HTMLElement[] = []
  private tagsShown = false
  private tagWidths: number[] = []
  private corner = new THREE.Vector3()
  private rods!: THREE.InstancedMesh
  private beads!: THREE.InstancedMesh
  private instance = new THREE.Matrix4()

  /**
   * Builds the scene without holding the main thread for long. Resolves to null, with
   * everything released, if `cancelled()` turns true first. Throws if WebGL is unavailable.
   */
  static async create(canvas: HTMLCanvasElement, cancelled: () => boolean): Promise<StackScene | null> {
    // Start in a task of its own, not inside the one that mounted the component.
    await nextTask()
    if (cancelled()) return null
    const slicer = new Slicer(cancelled) // counts creating the WebGL context as part of the first slice
    const scene = new StackScene(canvas)
    try {
      await scene.build(slicer)
      return scene
    } catch (err) {
      scene.dispose()
      if (err === CANCELLED) return null
      throw err
    }
  }

  private constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
  }

  private async build(slicer: Slicer) {
    const renderer = this.renderer
    await slicer.pace()

    const room = new RoomEnvironment()
    let envMap: THREE.Texture
    try {
      // The room's area-light panels are strong HDR emitters. Seen at a glancing angle (the About pose),
      // the flat tops mirror the panel above and behind the stack and wash out to silver.
      // Dimming the panels keeps the soft wall reflections that shape the metal, without the glare.
      room.traverse((o) => {
        const m = (o as THREE.Mesh).material
        if (m instanceof THREE.MeshLambertMaterial && m.emissiveIntensity > 1) m.emissiveIntensity *= ROOM_PANEL_GAIN
      })
      // Compile the room's shaders without blocking. The capture below renders into a target, which
      // selects shader variants without tone mapping, so compile them with a target bound as well.
      const probe = new THREE.WebGLRenderTarget(1, 1)
      renderer.setRenderTarget(probe)
      const compiling = renderer.compileAsync(room, this.camera)
      renderer.setRenderTarget(null)
      try {
        await slicer.wait(compiling)
      } finally {
        probe.dispose()
      }
      const pmrem = new THREE.PMREMGenerator(renderer)
      envMap = pmrem.fromScene(room, 0.04).texture
      pmrem.dispose()
    } finally {
      room.dispose()
    }
    this.scene.environment = envMap
    this.scene.environmentIntensity = 0.95
    this.disposables.push(envMap)

    // Studio lighting: warm-white key, violet rim from behind, cool fill from below.
    const key = new THREE.DirectionalLight('#fff6ee', 2.4)
    key.position.set(4, 8, 6)
    const rim = new THREE.DirectionalLight('#b47cff', 3.6)
    rim.position.set(-6, 3, -6)
    const fill = new THREE.DirectionalLight('#9aa8ff', 0.7)
    fill.position.set(2, -5, 4)
    this.scene.add(key, rim, fill)

    this.camera.position.set(0, 0, CAMERA_Z)
    this.camera.lookAt(0, 0, 0)

    await slicer.pace()
    const kit = createStackKit(renderer, LAYERS)
    // The kit keeps adding each slab's own materials, textures and geometry to its list as it builds them.
    this.disposables.push({ dispose: () => kit.disposables.forEach((d) => d.dispose()) })
    // Engraved labels use the display font. If it is still loading, draw them again once it is in.
    if (!labelFontLoaded()) document.fonts?.ready.then(() => this.slabs.forEach((s) => s.redraw()))
    for (let i = 0; i < LAYERS.length; i++) {
      await slicer.pace()
      const slab = kit.build(i)
      // A material's envMapIntensity only applies to its own envMap, not scene.environment.
      // Give the glass its own reference so its reflection can stay low and read as black glass.
      slab.lit.forEach((l) => (l.material.envMap = envMap))
      this.root.add(slab.group)
      this.slabs.push(slab)
    }

    // Light rods between neighbouring layers, with a bead of data riding each one. Each set is one
    // instanced draw. The rods share one colour and one opacity, so they blend the same in any order.
    await slicer.pace()
    const rodGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 10)
    const beadGeo = new THREE.SphereGeometry(0.034, 16, 12)
    const rodMat = new THREE.MeshBasicMaterial({ color: '#b48cff', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })
    const beadMat = new THREE.MeshBasicMaterial({ color: '#f3eaff', toneMapped: false })
    this.rods = new THREE.InstancedMesh(rodGeo, rodMat, RODS)
    this.beads = new THREE.InstancedMesh(beadGeo, beadMat, RODS)
    for (const set of [this.rods, this.beads]) {
      set.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      set.frustumCulled = false // the instances move every frame, so stored bounds would go stale
      set.visible = false
      this.root.add(set)
    }
    this.disposables.push(rodGeo, beadGeo, rodMat, beadMat, this.rods, this.beads)
    this.scene.add(this.root)

    // Compile every shader the stack uses without blocking, the hidden rods' too, so neither
    // the first frame nor the first time the stack opens waits on the GPU.
    const meshes: THREE.Object3D[] = []
    this.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes.push(o)
    })
    const compiled: Promise<unknown>[] = []
    for (const mesh of meshes) {
      compiled.push(renderer.compileAsync(mesh, this.camera, this.scene))
      await slicer.pace()
    }
    await slicer.wait(Promise.all(compiled))

    // Upload the canvas textures now, spread over slices, rather than all inside the first frame.
    for (const slab of this.slabs) {
      for (const texture of slab.textures) {
        renderer.initTexture(texture)
        await slicer.pace()
      }
    }

    this.resize()
    this.pose = { ...this.targetPose() }

    // Render each slab once, and the rods, into an empty scissor box. Nothing reaches the screen,
    // but their geometry is uploaded and their shaders' first-use setup is done here, one slice
    // each, instead of all inside the first frame.
    const scissor = renderer.getScissor(new THREE.Vector4())
    const groups: THREE.Object3D[][] = [...this.slabs.map((s) => [s.group]), [this.rods, this.beads]]
    renderer.setScissorTest(true)
    renderer.setScissor(0, 0, 0, 0)
    try {
      for (const group of groups) {
        for (const g of groups) for (const o of g) o.visible = g === group
        renderer.render(this.scene, this.camera)
        await slicer.pace()
      }
    } finally {
      renderer.setScissorTest(false)
      renderer.setScissor(scissor)
      this.slabs.forEach((s) => (s.group.visible = true))
      this.rods.visible = this.beads.visible = false
    }
  }

  /** Optional HTML labels that follow each slab while the stack is open (desktop only). */
  setTags(tags: HTMLElement[]) {
    this.tags = tags
    this.measureTags()
    // Their widths depend on the text font: measure again once fonts have loaded.
    document.fonts?.ready.then(() => this.measureTags())
  }

  private measureTags() {
    this.tagWidths = this.tags.map((t) => t.offsetWidth)
  }

  resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    this.mobile = w < 800 || w / h < 0.9
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobile ? 1.5 : 2))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAMERA_Z
    this.halfW = this.halfH * this.camera.aspect
    this.wasVisible = true
    this.measureTags()
  }

  private targetPose(): Pose {
    const p = stack.progress
    const fit = Math.min(1, (this.halfW * 2 * 0.82) / 3.9)
    const poses = posesFor(this.mobile, fit)

    let pose = mixPose(poses.hero, poses.about, p.about)
    pose = mixPose(pose, poses.skills, p.skillsIn)
    pose = { ...pose, explode: Math.max(pose.explode * (1 - p.skillsIn), smoothstep(0, SKILLS_OPEN_END, p.skills)) }
    // Leave upward as the work act arrives, still open.
    pose = { ...pose, fy: pose.fy + smoothstep(0, 1, p.skillsOut) * 3.4, rotY: pose.rotY + p.skillsOut * 0.8 }
    // Come back whole for the close.
    pose = mixPose(pose, poses.contact, smoothstep(0, 1, p.contact))
    return pose
  }

  private targetAccent(i: number) {
    const p = stack.progress
    // Intelligence carries the brand colour at rest; while the About statement names a layer, that one does.
    const idle = i === (stack.aboutLayer >= 0 ? stack.aboutLayer : 1) ? 1 : 0
    if (p.skills <= 0 || p.contact > 0) {
      const inSkills = Math.max(p.skillsIn * (1 - p.contact), 0)
      return lerp(idle, 0, inSkills)
    }
    // Hold the last layer out once the cycle is done, rather than closing it early.
    const d = Math.abs(Math.min(activeLayerFloat(p.skills), LAYERS.length - 1) - i)
    const on = 1 - smoothstep(0.28, 0.62, d)
    return on * (1 - p.skillsOut)
  }

  /** Advance one frame. dt in seconds. */
  tick(dt: number) {
    const reduced = stack.reduced
    this.elapsed += dt
    const target = this.targetPose()
    const k = reduced ? 1 : 1 - Math.exp(-dt * 7)
    this.pose = mixPose(this.pose, target, k)
    const pose = this.pose

    if (!reduced) {
      const pk = 1 - Math.exp(-dt * 4)
      this.pointer.x = lerp(this.pointer.x, stack.pointer.x, pk)
      this.pointer.y = lerp(this.pointer.y, stack.pointer.y, pk)
    }

    const pitch = lerp(COMPACT_PITCH, this.mobile ? 0.66 : 1.0, pose.explode)
    const sway = reduced ? 0 : pose.sway
    this.root.position.set(pose.fx * this.halfW, pose.fy * this.halfH, 0)
    this.root.scale.setScalar(pose.scale)
    this.root.rotation.set(
      pose.tiltX + this.pointer.y * 0.12 * sway,
      pose.rotY + Math.sin(this.elapsed * 0.45) * 0.22 * sway + this.pointer.x * 0.3 * sway,
      Math.sin(this.elapsed * 0.3) * 0.03 * sway,
    )

    const mid = (LAYERS.length - 1) / 2
    this.slabs.forEach((slab, i) => {
      const a = (this.accent[i] = lerp(this.accent[i], this.targetAccent(i), k))
      slab.group.position.set(0, (mid - i) * pitch, a * 1.05 * pose.explode)
      slab.chassis.color.copy(PALETTE.graphite).lerp(PALETTE.violet, a)
      slab.lit.forEach((l) => {
        l.material.emissiveIntensity = lerp(l.rest, l.on, a)
        if (l.tint) l.material.color.copy(l.tint.rest).lerp(l.tint.on, a)
      })
      slab.led.color.copy(PALETTE.ledDim).lerp(PALETTE.ledOn, Math.max(a, 0.18))
    })

    // Rods span from the top of each layer to the underside of the one above.
    const open = smoothstep(0.2, 0.6, pose.explode)
    const span = pitch - SLAB_REACH.above - SLAB_REACH.below
    const showRods = open > 0.01 && span > 0.05
    this.rods.visible = this.beads.visible = showRods
    if (showRods) {
      const m = this.instance
      for (let n = 0; n < RODS; n++) {
        const [x, z] = PILLAR_SPOTS[n % PILLAR_SPOTS.length]
        const gap = Math.floor(n / PILLAR_SPOTS.length)
        const base = (mid - gap - 1) * pitch + SLAB_REACH.above
        this.rods.setMatrixAt(n, m.makeScale(open, span, open).setPosition(x, base + span / 2, z))
        const phase = (this.elapsed * (reduced ? 0 : 0.42) + n * 0.37 + (n % 4) * 0.13) % 1
        const size = open * Math.sin(phase * Math.PI)
        this.beads.setMatrixAt(n, m.makeScale(size, size, size).setPosition(x, base + span * phase, z))
      }
      this.rods.instanceMatrix.needsUpdate = true
      this.beads.instanceMatrix.needsUpdate = true
    }

    this.updateTags(pose)

    // Skip rendering while the stack is fully off screen.
    const reach = (pitch * LAYERS.length * 0.5 + 1.6) * pose.scale
    const visible = Math.abs(this.root.position.y) - reach < this.halfH && Math.abs(this.root.position.x) - reach < this.halfW
    if (visible || this.wasVisible) this.renderer.render(this.scene, this.camera)
    this.wasVisible = visible
  }

  private updateTags(pose: Pose) {
    if (!this.tags.length) return
    const p = stack.progress
    const show = !this.mobile && pose.explode > 0.5 && p.skillsOut < 0.35 && p.contact === 0
    if (!show) {
      if (this.tagsShown) this.tags.forEach((t) => (t.style.opacity = '0'))
      this.tagsShown = false
      return
    }
    this.tagsShown = true
    const vis = smoothstep(0.5, 1, pose.explode) * (1 - smoothstep(0, 0.35, p.skillsOut))
    const w = window.innerWidth
    const h = window.innerHeight
    this.root.updateMatrixWorld()
    this.slabs.forEach((slab, i) => {
      const tag = this.tags[i]
      if (!tag) return
      // Leftmost point of the slab on screen: its back-left corner at this camera angle.
      this.corner.set(-SLAB.w / 2 - 0.25, 0, -SLAB.d / 2)
      slab.group.localToWorld(this.corner)
      this.corner.project(this.camera)
      // Keep the label on screen: its right edge never goes left of its own width plus a margin.
      const x = Math.max((this.corner.x * 0.5 + 0.5) * w, (this.tagWidths[i] ?? 0) + 20)
      const y = (-this.corner.y * 0.5 + 0.5) * h
      tag.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-100%, -50%)`
      tag.style.opacity = (vis * (0.4 + 0.6 * this.accent[i])).toFixed(3)
    })
  }

  dispose() {
    this.disposables.forEach((d) => d.dispose())
    this.renderer.dispose()
  }
}
