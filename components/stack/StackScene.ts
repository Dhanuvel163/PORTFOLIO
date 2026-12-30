import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { stack, LAYERS, SKILLS_OPEN_END, activeLayerFloat, isStackMobile, stackPoses, type Pose } from '@/lib/stack'
import { createStackKit, labelFontLoaded, PALETTE, PILLAR_SPOTS, SLAB, SLAB_REACH, type Slab } from './slabs'
import { createLaptop, laptopFontLoaded, type Laptop } from './laptop'

/*
  "The Stack": five slabs, one per layer of a product (Interface, Intelligence,
  Services, Data, Infrastructure). Modelled in code (see slabs.ts), so there is no
  model file to load. When the stack opens, light rods join the layers and beads
  of data travel up between them.

  Every frame the scene turns scroll progress (lib/stack.ts) into a target pose,
  eases the shown pose toward it, and renders. Poses are written as fractions of
  the visible half width and half height, so they hold at any screen size.

  For the close (Contact) the stack folds into a thin laptop once it has come in
  (see laptop.ts): the lower layers slide into the second, which becomes the base,
  the top layer closes onto it as the lid; both thin down and tuck their hardware
  away, the lid swings open, keys rise out of the base and the screen powers on
  and types out the email. It unfolds again if the page leaves Contact.

  StackScene.create builds it in short slices with the main thread handed back in
  between, and compiles every shader and uploads every texture before the first
  frame. The page stays smooth while the stack loads, and nothing stalls the first
  time the stack opens.
*/

const COMPACT_PITCH = 0.48
const FOV = 30
const CAMERA_Z = 14
const ROOM_PANEL_GAIN = 0.25
/** One rod (and one bead) per pillar spot in each gap between layers. */
const RODS = (LAYERS.length - 1) * PILLAR_SPOTS.length
/** Longest run of build work before the browser gets the main thread back. */
const SLICE_MS = 8

/** The layers that become the laptop's lid and base; the others slide into the base. */
const LID = 0
const BASE = 1
/**
 * The fold: how long it takes, the Contact progress that starts it and the one that undoes it, and the folded
 * laptop in the stack's own space: the base's middle (y) and how far forward it comes (z), so the open laptop
 * is centred on the stack's pivot; how thick the base and the lid end up, as shares of a slab; the gap the
 * closed lid leaves over the base; and the lid's open angle (radians), square to the reader at the laptop
 * pose's tilt.
 */
const FOLD = {
  seconds: 1.9,
  /** A beat for the stack to land before it starts to fold. */
  hold: 0.25,
  on: 0.88,
  off: 0.6,
  baseY: -1.06,
  z: 0.34,
  base: 0.45,
  lid: 0.28,
  gap: 0.006,
  open: 1.86,
}
/** How high the closed lid's middle sits over the base's, at their thicknesses. */
const lidRest = (baseScale: number, lidScale: number) => (SLAB.h / 2) * (baseScale + lidScale) + FOLD.gap
/**
 * The entrance, once the scene is ready: the canvas fades in while the layers settle down into place one after
 * another, the bottom one first, and the stack turns a little as it lands. Seconds and stack-space units.
 */
const INTRO = { fade: 0.6, layer: 1.2, stagger: 0.08, drop: 0.9, turn: -0.35 }
const INTRO_END = INTRO.layer + INTRO.stagger * (LAYERS.length - 1)
/** How far the base's and the lid's own parts go into them as the laptop forms: the parts on their glass, and
 *  their tops (bezel and glass), which go just under the chassis's top so the deck is one piece with it. */
const TUCK = { deck: 0.3, top: 0.03, edge: 0.96 }

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
// How far the phone's stack is on its way to the Skills window as that act rises (see ride()).
const meetAt = (t: number) => easeInOut(clamp01(t / 0.5))
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4)
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
/** Ends a little past 1 and settles back, as the lid of a laptop does when it is pushed open. */
const backOut = (t: number, s = 1.2) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2)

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

/**
 * Gives the main thread back to the browser and resumes once it has drawn its next frame, so two slices never
 * share a frame and the page's own animations (the hero's entrance plays while this builds) keep moving.
 * A hidden page draws no frames: there it resumes in the next task.
 */
function nextTask() {
  return new Promise<void>((resolve) => {
    const resume = () => {
      const channel = new MessageChannel()
      channel.port1.onmessage = () => {
        channel.port1.close()
        resolve()
      }
      channel.port2.postMessage(null)
    }
    if (document.visibilityState === 'hidden') resume()
    else requestAnimationFrame(resume)
  })
}

const CANCELLED = Symbol('cancelled')

/** Splits build work into slices of about SLICE_MS, and stops it once the scene is no longer wanted. */
/**
 * Resolves once the GPU has worked through everything sent to it so far, checking between tasks, so the page never
 * waits on it. A query that needs an answer from the GPU (a shader's uniforms, on its first draw) otherwise blocks
 * the page until the GPU has caught up with all the work before it. Gives up after a second.
 */
function gpuCaughtUp(gl: WebGLRenderingContext | WebGL2RenderingContext): Promise<void> {
  if (!('fenceSync' in gl)) return Promise.resolve()
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) return Promise.resolve()
  gl.flush()
  const until = performance.now() + 1000
  return new Promise((resolve) => {
    const check = () => {
      if (gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED || performance.now() > until) {
        gl.deleteSync(fence)
        resolve()
      } else setTimeout(check, 4)
    }
    check()
  })
}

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
  private canvas: HTMLCanvasElement
  /** Seconds since the first frame, while the entrance plays; null once it is over. */
  private intro: number | null = 0
  private wasVisible = true
  private mobile = false
  /** On a phone, the Skills act's window for the stack: its middle (fy) and how much of its size the stack keeps. */
  private skillsWindow: { fy: number; fit: number } | null = null
  /** On a phone, the middle (fy) of the room the Contact act leaves over its heading once the act has come in. */
  private contactFy: number | null = null
  private halfH = 1
  private halfW = 1
  private tags: HTMLElement[] = []
  private tagsShown = false
  private tagWidths: number[] = []
  private corner = new THREE.Vector3()
  private rods!: THREE.InstancedMesh
  private beads!: THREE.InstancedMesh
  private instance = new THREE.Matrix4()
  private laptop!: Laptop
  /** The base's and the lid's parts that sink into them as the laptop forms (the parts on their glass, and
   *  their tops), with the height each stands at and how far it goes. */
  private decks: { part: THREE.Object3D; y: number; depth: number }[] = []
  /** The base's and the lid's seams, vents, lights and ports, which tuck into their sides as the laptop forms
   *  (`all`: in from every side; otherwise in from the front only, so the base keeps its ports). */
  private trims: { part: THREE.Object3D; all: boolean }[] = []
  /** 0 the stack, 1 the open laptop; moves on its own clock once Contact starts or undoes it. */
  private fold = 0
  private folding = false
  private folded = false
  /** Scene time the fold may start at, once Contact has asked for it. */
  private foldFrom = 0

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
    this.canvas = canvas
    // Hidden until the entrance fades it in.
    canvas.style.opacity = '0'
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0x000000, 0)
    // Asking whether each shader compiled makes the page wait for the GPU to catch up (240 ms on a mid-range
    // phone while the page is still loading). The answer is only ever logged, so only ask while developing.
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production'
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

    // The laptop's own parts, hidden until the close: keys, trackpad and hinge on the base, the screen under the lid.
    await slicer.pace()
    const laptop = (this.laptop = createLaptop(renderer.capabilities.getMaxAnisotropy(), this.slabs[BASE].chassis))
    this.disposables.push(laptop)
    laptop.lit.forEach((m) => (m.envMap = envMap))
    this.slabs[BASE].group.add(laptop.deck)
    this.slabs[LID].group.add(laptop.cover, laptop.screen)
    for (const i of [LID, BASE]) {
      this.slabs[i].group.children.forEach((part) => {
        const { deck, trim } = part.userData
        if (deck || trim === 'top') this.decks.push({ part, y: part.position.y, depth: deck ? TUCK.deck : TUCK.top })
        else if (trim === 'seam' || trim === 'face') this.trims.push({ part, all: trim === 'seam' || i === LID })
      })
    }
    if (!laptopFontLoaded()) document.fonts?.ready.then(() => laptop.redraw())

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
    for (const texture of [...this.slabs.flatMap((s) => s.textures), ...laptop.textures]) {
      renderer.initTexture(texture)
      await slicer.pace()
    }

    // Let the GPU finish those uploads before the first draws below ask it anything (on a mid-range phone the page
    // otherwise stalls for ~200 ms here while the GPU catches up).
    await slicer.wait(gpuCaughtUp(renderer.getContext()))

    this.resize()
    this.pose = { ...this.targetPose() }
    // The Skills window and the Contact act change size as their text settles (fonts, the layer list), so both are
    // measured again then.
    const watch = new ResizeObserver(() => {
      this.measureSkillsWindow(window.innerHeight)
      this.measureContactRoom(window.innerHeight)
    })
    document.querySelectorAll('[data-stack-window], #contact').forEach((el) => watch.observe(el))
    this.disposables.push({ dispose: () => watch.disconnect() })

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

  /*
    The phone's Skills act is one pinned screen whose window takes what its text leaves, so on a short phone it is
    small and sits high. The stack is placed on that window's middle (the act's top is the screen's top while it is
    pinned) and shrinks, never grows, when the window is shorter than the stack at its usual size.
  */
  private measureSkillsWindow(h: number) {
    const win = document.querySelector<HTMLElement>('[data-stack-window]')
    const act = document.getElementById('skills')
    if (!this.mobile || !win || !act || win.offsetHeight === 0) return void (this.skillsWindow = null)
    const top = win.getBoundingClientRect().top - act.getBoundingClientRect().top
    this.skillsWindow = {
      fy: 1 - (2 * (top + win.offsetHeight / 2)) / h,
      fit: Math.min(1, Math.max(0.75, win.offsetHeight / (h * 0.42))),
    }
  }

  /*
    The phone's Contact act puts its words at the bottom and leaves the room above them to the laptop. Once the act
    has come in (HomeMotion's contact track ends with its top 10% down the screen) that room runs from there to the
    heading, and the stack and then the laptop sit on its middle, whatever the phone's height.
  */
  private measureContactRoom(h: number) {
    const act = document.getElementById('contact')
    const title = document.getElementById('contact-title')
    if (!this.mobile || !act || !title) return void (this.contactFy = null)
    const top = 0.1 * h
    const bottom = top + title.getBoundingClientRect().top - act.getBoundingClientRect().top
    this.contactFy = 1 - (top + bottom) / h
  }

  private measureTags() {
    this.tagWidths = this.tags.map((t) => t.offsetWidth)
  }

  resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    this.mobile = isStackMobile(w, h)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobile ? 1.5 : 2))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAMERA_Z
    this.halfW = this.halfH * this.camera.aspect
    this.wasVisible = true
    this.measureTags()
    this.measureSkillsWindow(h)
    this.measureContactRoom(h)
  }

  private targetPose(): Pose {
    const p = stack.progress
    const fit = Math.min(1, (this.halfW * 2 * 0.82) / 3.9)
    const poses = stackPoses(this.mobile, fit)

    const win = this.skillsWindow
    if (win) poses.skills = { ...poses.skills, fy: win.fy, scale: poses.skills.scale * win.fit }
    if (this.contactFy !== null) {
      poses.contact = { ...poses.contact, fy: this.contactFy }
      poses.laptop = { ...poses.laptop, fy: this.contactFy }
    }
    let pose = mixPose(poses.hero, poses.about, p.about)
    pose = mixPose(pose, poses.skills, this.mobile ? meetAt(p.skillsIn) : p.skillsIn)
    pose = { ...pose, explode: Math.max(pose.explode * (1 - p.skillsIn), smoothstep(0, SKILLS_OPEN_END, p.skills)) }
    // Leave upward as the work act arrives, still open.
    pose = { ...pose, fy: pose.fy + smoothstep(0, 1, p.skillsOut) * 3.4, rotY: pose.rotY + p.skillsOut * 0.8 }
    // Come back whole for the close, then fold into the laptop.
    pose = mixPose(pose, poses.contact, this.mobile ? meetAt(p.contact) : smoothstep(0, 1, p.contact))
    if (this.fold > 0) pose = mixPose(pose, poses.laptop, easeInOut(clamp01(this.fold / 0.8)))
    // Leave with the Contact act as the footer's links come up, at the page's pace: a screen's height is 2 halfH.
    if (p.contactOut > 0) pose = { ...pose, fy: pose.fy + p.contactOut * 2 }
    return pose
  }

  private targetAccent(i: number) {
    // The laptop is graphite: the colour leaves the layers as they fold.
    return this.layerAccent(i) * (1 - smoothstep(0, 0.35, this.fold))
  }

  private layerAccent(i: number) {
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
    let intro = 1
    if (this.intro !== null) {
      this.intro = reduced ? INTRO_END : this.intro + dt
      intro = easeOut(clamp01(this.intro / INTRO_END))
      this.canvas.style.opacity = smoothstep(0, INTRO.fade, this.intro).toFixed(3)
      if (this.intro >= INTRO_END) {
        this.intro = null
        this.canvas.style.opacity = ''
      }
    }
    // The close: fold once the stack has come in for Contact, unfold (a little faster) if the page leaves it.
    // On a phone it folds as soon as it has met the Contact act (see ride()), so the laptop is formed as the act settles.
    const contact = stack.progress.contact
    const [on, off] = this.mobile ? [0.55, 0.35] : [FOLD.on, FOLD.off]
    if (contact >= on && !this.folding) {
      this.folding = true
      this.foldFrom = this.elapsed + (this.fold > 0 ? 0 : FOLD.hold)
    } else if (contact <= off) this.folding = false
    const step = dt / FOLD.seconds
    if (reduced) this.fold = this.folding ? 1 : 0
    else if (!this.folding) this.fold = Math.max(0, this.fold - step * 1.5)
    else if (this.elapsed >= this.foldFrom) this.fold = Math.min(1, this.fold + step)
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
    this.root.position.set(pose.fx * this.halfW, (pose.fy + this.ride()) * this.halfH, 0)
    this.root.scale.setScalar(pose.scale)
    this.root.rotation.set(
      pose.tiltX + this.pointer.y * 0.12 * sway,
      pose.rotY + Math.sin(this.elapsed * 0.45) * 0.22 * sway + this.pointer.x * 0.3 * sway + (1 - intro) * INTRO.turn,
      Math.sin(this.elapsed * 0.3) * 0.03 * sway,
    )

    const mid = (LAYERS.length - 1) / 2
    const fold = this.fold
    // As the laptop forms, every layer gathers to the base's place (the lid to just above it), the gaps
    // closing evenly so no layer passes another, around the stack's middle, while the base and the lid thin
    // down; as the lid opens the laptop settles to where the open one is centred. The base's glass goes dark
    // as it sinks.
    const gather = easeInOut(smoothstep(0, 0.42, fold))
    const rise = easeInOut(this.lidOpening(fold))
    const thin = smoothstep(0.08, 0.34, fold)
    const baseScale = lerp(1, FOLD.base, thin)
    const lidScale = lerp(1, FOLD.lid, thin)
    const lidY = lidRest(baseScale, lidScale)
    const baseY = lerp(-lidY / 2, FOLD.baseY, rise)
    const baseZ = lerp(0, FOLD.z, rise)
    const baseDim = 1 - smoothstep(0.05, 0.3, fold)
    this.slabs.forEach((slab, i) => {
      const a = (this.accent[i] = lerp(this.accent[i], this.targetAccent(i), k))
      let y = (mid - i) * pitch + this.introDrop(i)
      let z = a * 1.05 * pose.explode
      if (fold > 0) {
        y = lerp(y, baseY + (i === LID ? lidY : 0), gather)
        z = lerp(z, baseZ, gather)
      }
      slab.group.position.set(0, y, z)
      slab.chassis.color.copy(PALETTE.graphite).lerp(PALETTE.violet, a)
      const dim = i === BASE ? baseDim : 1
      slab.lit.forEach((l) => {
        l.material.emissiveIntensity = lerp(l.rest, l.on, a) * dim
        if (l.tint) l.material.color.copy(l.tint.rest).lerp(l.tint.on, a)
      })
      slab.led.color.copy(PALETTE.ledDim).lerp(PALETTE.ledOn, Math.max(a, 0.18))
    })
    if (fold > 0) this.formLaptop(fold, dt, baseScale, lidScale)
    else if (this.folded) this.clearLaptop()

    // Rods span from the top of each layer to the underside of the one above.
    const open = smoothstep(0.2, 0.6, pose.explode) * intro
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

  /** How far above its place a layer still is during the entrance. The lower a layer, the sooner it starts, so
   *  the layers never pass one another. */
  /*
    On a phone the Skills act's window, and later the Contact act's top, come up the screen with the page, so the
    stack goes to meet them: it reaches its place in the act by the time that has risen halfway (meetAt), then rides
    up with it until the act settles (Skills pins; Contact's span is 0.9 of a screen). The ride is the page's own
    move (a screen is 2 halfH), added after the easing toward the pose so the stack keeps step with a fling
    instead of trailing it.
  */
  private ride() {
    if (!this.mobile) return 0
    const { skillsIn, contact } = stack.progress
    const along = (t: number, screens: number) => (t > 0 && t < 1 ? -2 * screens * (1 - t) * meetAt(t) : 0)
    return along(skillsIn, 1) + along(contact, 0.9)
  }

  private introDrop(i: number) {
    if (this.intro === null) return 0
    const t = clamp01((this.intro - (LAYERS.length - 1 - i) * INTRO.stagger) / INTRO.layer)
    return (1 - easeOut(t)) * INTRO.drop
  }

  /** How far through its swing the lid is, 0 to 1, over its part of the fold. */
  private lidOpening(fold: number) {
    return clamp01((fold - 0.36) / 0.5)
  }

  /** The laptop part of the fold, after the layers have been placed for it. */
  private formLaptop(fold: number, dt: number, baseScale: number, lidScale: number) {
    this.folded = true
    // The other layers shrink a little first, so none of their faces lies in one of the base's as they meet,
    // flatten as they slide in, and are not drawn once inside it (before the lid lifts).
    const shrink = lerp(1, 0.96, smoothstep(0, 0.18, fold))
    const flatten = lerp(1, 0.3, smoothstep(0.08, 0.34, fold))
    this.slabs.forEach((slab, i) => {
      if (i === LID || i === BASE) return
      slab.group.scale.set(shrink, flatten, shrink)
      slab.group.visible = fold < 0.36
    })
    // The base's and the lid's own hardware goes into them: parts and tops sink, seams, vents, lights and the
    // lid's ports tuck into the sides. What is left is plain metal for the laptop's own parts.
    const tuck = smoothstep(0.04, 0.3, fold)
    this.decks.forEach(({ part, y, depth }) => (part.position.y = y - depth * tuck))
    const edge = lerp(1, TUCK.edge, tuck)
    this.trims.forEach(({ part, all }) => {
      part.scale.set(all ? edge : 1, 1, edge)
      part.visible = tuck < 1
    })
    this.slabs[BASE].group.scale.set(1, baseScale, 1)

    // The lid swings open about its back bottom edge (where the hinge would be), overshooting a touch before it
    // settles.
    const t = this.lidOpening(fold)
    const phi = -FOLD.open * (t > 0 ? backOut(t) : 0)
    const lid = this.slabs[LID].group
    lid.scale.set(1, lidScale, 1)
    const hy = (-SLAB.h / 2) * lidScale
    const hz = -SLAB.d / 2
    const c = Math.cos(phi)
    const s = Math.sin(phi)
    lid.position.y += hy - (hy * c - hz * s)
    lid.position.z += hz - (hy * s + hz * c)
    lid.rotation.x = phi

    this.laptop.update({
      fold,
      dt,
      baseScale,
      lidScale,
      turn: this.root.rotation.y,
      mailHover: stack.mailHover,
      reduced: stack.reduced,
    })
  }

  /** Back to the stack exactly as it was before the fold. */
  private clearLaptop() {
    this.folded = false
    this.slabs.forEach((slab) => {
      slab.group.scale.set(1, 1, 1)
      slab.group.visible = true
    })
    this.slabs[LID].group.rotation.x = 0
    this.decks.forEach(({ part, y }) => (part.position.y = y))
    this.trims.forEach(({ part }) => {
      part.scale.set(1, 1, 1)
      part.visible = true
    })
    this.laptop.reset()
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
    const fade = this.intro === null ? 1 : smoothstep(0, INTRO.fade, this.intro)
    const vis = smoothstep(0.5, 1, pose.explode) * (1 - smoothstep(0, 0.35, p.skillsOut)) * fade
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
