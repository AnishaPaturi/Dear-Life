# World Rendering Architecture

## Repository baseline

The application uses React views and inline SVG artwork. The dependency
manifest contains no PixiJS, sprite-atlas pipeline, or third-party scene
renderer. A first interactive DOM/SVG room prototype now exists, but no
world-rendering benchmark or device frame-rate/memory measurement exists.

## Candidate evaluation status

| Candidate | Potential fit | Trade-off | Repository evidence |
|---|---|---|---|
| Layered DOM/CSS and SVG | Accessible controls, responsive composition, easy React integration, low setup cost | Complex occlusion, many independently moving sprites, and dense animation can increase layout/paint work | Implemented as the first prototype in `WorldArtwork.tsx` and `MyLittleWorld.tsx`; only one narrow browser viewport has been visually inspected |
| Canvas 2D with scene graph | Direct drawing, custom depth ordering/hit tests, broad web support | Must add accessible semantic overlays, handle scaling/input/resource cleanup, and build most scene infrastructure | No current engine/prototype or benchmark |
| PixiJS/WebGL | Scene graph, sprite batching, texture handling and GPU rendering for richer scenes | New dependency, texture/memory lifecycle and native WebView variation; accessibility remains overlay-driven | Not in dependencies; no app-specific device measurements |
| Custom WebGL | Full control over rendering pipeline | Highest implementation, shader, accessibility and maintenance cost | No graphics implementation or benchmark |

## Decision

**The current prototype uses layered React/DOM and SVG; this is not yet a
production-engine decision.** It is the lowest-friction approach for an
accessible initial implementation and does not add a renderer dependency. The
specification still requires measured performance before adopting it as the
production renderer or replacing it with Canvas/PixiJS.

## Current prototype

- Seven room records define separate color, wall/floor details, furniture hit
  targets, labels, and module destinations.
- Room illustrations and furniture/avatar/pet art are original inline SVG
  paths; DOM controls provide keyboard semantics, touch hit areas, room
  navigation, wardrobe settings and furniture editing.
- Furniture instances have per-room IDs, normalized positions, rotation, local
  storage, and explicit add/store/arrange controls. Avatar/companion positions
  use bounded helpers; room movement does not yet have obstacle collision.
- Browser-canvas screenshots were inspected at 749 × 668 CSS pixels. This is
  not a substitute for the required desktop/mobile width matrix, native WebView,
  screen-reader tests or frame-rate/memory profiling.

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

## Target scene model (partially implemented)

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
alternatives, and reduced-motion behavior. Current art and local interactions
are a prototype milestone, not complete 2.5D engine acceptance.
