# Portfolio redesign brief

Self-authored brief (creative direction was delegated). It follows the scroll-craft workflow:
journey, grammar, signature move, feeling curve, device table, then the build.

## Rules taken from the referenced skills

| Source | What it gives this page |
| --- | --- |
| scroll-craft (nateherkai) | Journey beats, one peak, 4+ device families with none repeated back to back, at most 2 scrubbed acts, taste floor and the anti-slop refuse list |
| iart.ai `gsap-web` and `60fps-animation` | Lenis synced to ScrollTrigger through `gsap.ticker` with `lagSmoothing(0)`, `useGSAP` cleanup, `ease: "none"` on scrubbed tweens, transform and opacity only, reduced-motion gating |
| three.js | The 3D object, built in code (no model file to download) |
| patterncraft | One masked grid pattern behind the product act. Nowhere else. |
| animate (cth9191) | Its list of generic AI patterns to avoid: centred title on a gradient, everything fading in, glows on chrome, particle bursts |
| mcp-for-blender | Not used. It needs Blender running locally with its add-on, and Blender is not installed. The object is modelled procedurally in three.js instead. |

### Refuse list (removed from the old site or never added)
Particle canvas, floating geometric shapes, pulsing grid, gradient blobs, glass blur cards,
three equal card columns, eyebrow labels on every section, `01 / 06` section counters,
scroll-down arrows, gradient text, neon glows, custom cursors, emoji icons, em dashes in visible copy,
filler verbs (seamless, elevate, supercharge, cutting-edge), invented numbers.

## Grammar and signature move

- **Grammar:** chaptered editorial with one persistent 3D object.
- **Signature move, "The Stack":** a full stack developer, shown as a literal stack. Five rounded slabs
  sit together in the hero. In the skills act the stack pins and comes apart into its layers
  (Interface, Intelligence, Services, Data, Infrastructure). Each layer slides out in turn while
  its tools appear beside it. At the close it reassembles.
- **Ground drift:** the page colour moves dark, then light for the work and product acts, then dark again for the close.

## Journey and feeling curve

| # | Beat | Feeling | On-screen cause | Device family | 3D stack |
| --- | --- | --- | --- | --- | --- |
| 1 | Hero | Recognition | Name assembles line by line, the stack turns under the pointer | **kinetic** (split lines, masked) | Compact, right of the name, tilts with the pointer |
| 2 | About | Trust | A statement lights up word by word as it passes through the viewport, with the portrait revealed beside it | **text scrub** (not pinned) | Drifts right and turns side-on |
| 3 | Skills | **The peak** (wonder) | The stack pins and opens into five layers, and each layer slides out while its tools appear | **pin + 3D** (longest span, 4 viewports) | Explodes, then highlights each layer in turn |
| 4 | Work | Range | Selected projects travel sideways while the page turns light | **pan** rail | Leaves upward and stops rendering |
| 5 | Product | Proof | The CoverAI screenshot opens with a clip-path wipe over a masked grid | **reveal** | Hidden |
| 6 | Contact | Resolution | The ground turns dark again and the stack reassembles behind one large email link | **flow + magnet** CTA | Reassembled, centred, slow turn |

Checks: 6 device families, none adjacent twice; scrubbed acts: About and Skills (2); one peak (Skills has the
largest span); the close resolves with the object whole again and a clear call to action.

## Taste floor

- Type: Archivo (expanded width) for display, Geist for body. Two families.
- Colour: tinted near-black `#0e0c13` and cool off-white `#efedf3`. One accent, the existing brand violet `#9004ef`
  (`#b47cff` for text on dark, to meet contrast). No pure black, no flat grey for secondary text.
- Motion: transform, opacity and clip-path only. UI hovers 120 to 180ms with `cubic-bezier(0.23, 1, 0.32, 1)`.
- Reduced motion: no smooth scroll, no pinning, no idle spin. All content stays readable in plain flow.
- Mobile: the work rail becomes a native swipe rail, pinned stages use `100svh`, and WebGL pixel ratio is capped.
