# World Rendering Architecture

## Repository baseline

The current application uses React views and illustrated React/SVG components
for dashboard cards. The audited dependency manifest contains no PixiJS,
renderer, sprite-atlas pipeline, room scene graph, or 2.5D navigation system.
No world-rendering benchmark or device frame-rate/memory measurement exists.

## Candidate evaluation status

| Candidate | Potential fit | Trade-off | Repository evidence |
|---|---|---|---|
| Layered DOM/CSS and SVG | Accessible controls, responsive composition, easy React integration, low setup cost | Complex occlusion, many independently moving sprites, and dense animation can increase layout/paint work | Existing illustration patterns; no comparable room prototype or measurement |
| Canvas 2D with scene graph | Direct drawing, custom depth ordering/hit tests, broad web support | Must add accessible semantic overlays, handle scaling/input/resource cleanup, and build most scene infrastructure | No current engine/prototype or benchmark |
| PixiJS/WebGL | Scene graph, sprite batching, texture handling and GPU rendering for richer scenes | New dependency, texture/memory lifecycle and native WebView variation; accessibility remains overlay-driven | Not in dependencies; no app-specific device measurements |
| Custom WebGL | Full control over rendering pipeline | Highest implementation, shader, accessibility and maintenance cost | No graphics implementation or benchmark |

## Decision

**No renderer is selected yet.** The specification makes measured performance a
selection criterion, and the repository has no comparable room prototype or
supported-device benchmark. Selecting PixiJS, Canvas, or DOM now would claim
evidence that does not exist. Phase 2 must compare a small equivalent scene on
the current web stack and candidate renderer(s) before committing to a
production renderer.

## Required prototype and gates

1. Build the same representative room scene with independently placed furniture,
   character movement, pointer/touch hitboxes, depth sorting, and reduced motion.
2. Measure cold/warm load, frame rate under animation, memory/resource cleanup,
   hit-test response, and resize/orientation behavior at the required widths:
   320, 375, 390, 430, 768, 1024, 1440, and 1920 CSS pixels.
3. Test an iPhone WebView and representative desktop/mobile browsers before
   selecting a renderer. If a physical device is unavailable, state that gate as
   blocked rather than extrapolating.
4. Keep semantic furniture controls and module navigation separate from
   decorative rendering. A scene interaction must never block module access.

## Target scene model (not implemented)

Use logical scene coordinates and independent object records with a stable
instance ID, layer, depth key, hit area, accessible label, associated module,
valid interaction point, optional collision boundary, asset reference, and
animation state. Candidate layers remain: floor, walls, openings, wallpaper,
floor covering, background/interactable furniture, decorations, character,
pet, foreground objects, shadows, lighting, weather, particles, and interaction
indicators.

Implementation gates include collision-aware walkable areas, interruptible
activity-priority animations, texture reuse/cleanup, lazy room loading,
responsive composition, hidden-tab pausing, adaptive quality, keyboard/touch
alternatives, and reduced-motion behavior. No 2.5D room or asset is claimed as
implemented in this audit.
