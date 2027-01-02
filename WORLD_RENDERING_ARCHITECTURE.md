# World Rendering Architecture

## Repository baseline

The application uses React views and inline SVG artwork. The dependency
manifest contains no PixiJS, sprite-atlas pipeline, or third-party scene
renderer. The current implementation is still a DOM/SVG scene, not a selected
production game renderer; no frame-rate or memory benchmark has been run.

## Candidate evaluation status

| Candidate | Potential fit | Trade-off | Repository evidence |
|---|---|---|---|
| Layered DOM/CSS and SVG | Accessible controls, responsive composition, easy React integration, low setup cost | Complex occlusion, many independently moving sprites, and dense animation can increase layout/paint work | Implemented as the current prototype in `WorldArtwork.tsx` and `MyLittleWorld.tsx`; automated screenshots cover all rooms and major pages across responsive widths |
| Canvas 2D with scene graph | Direct drawing, custom depth ordering/hit tests, broad web support | Must add accessible semantic overlays, handle scaling/input/resource cleanup, and build most scene infrastructure | No current engine/prototype or benchmark |
| PixiJS/WebGL | Scene graph, sprite batching, texture handling and GPU rendering for richer scenes | New dependency, texture/memory lifecycle and native WebView variation; accessibility remains overlay-driven | Not in dependencies; no app-specific device measurements |
| Custom WebGL | Full control over rendering pipeline | Highest implementation, shader, accessibility and maintenance cost | No graphics implementation or benchmark |

## Decision

**The current prototype uses layered React/DOM and SVG; this is not yet a
production-engine decision.** It remains the accessible fallback until a
measured Canvas/PixiJS comparison can be made on supported browsers and an iOS
WebView. No renderer dependency or paid service was added.

## Current prototype

- Seven room records define separate color, wall/floor details, furniture hit
  targets, labels, and module destinations.
- Room illustrations and furniture/avatar/pet art are original inline SVG
  paths; DOM controls provide keyboard semantics, touch hit areas, room
  navigation, wardrobe settings and furniture editing.
- Furniture instances have stable per-room IDs, normalized positions, rotation,
  explicit add/store/arrange controls, and account-scoped Planner snapshot
  persistence. The one-time legacy localStorage import is assigned to the first
  account scope that claims it; old keys are retained as a recovery copy.
- Character movement uses a deterministic 2-unit A* grid, per-kind
  rotated furniture footprints, diagonal corner-cut prevention, and a
  stable depth key. Movement animates locally along waypoints and commits only
  its final position to Planner state, avoiding an account write for each
  animation frame. Adding, moving or rotating furniture cannot cover the
  character's current position. Conservative rotation-aware furniture bounds
  also prevent overlapping placement, dragging, floor placement and rotation;
  a blocked or disconnected destination is rejected.
- Automated Chrome evidence is saved in `artifacts/visual-qa/`: each room at
  320, 375, 390, 430, 768, 1024, 1440, and 1920 CSS px, and each major page at
  390 and 1440 CSS px. Horizontal overflow is checked at every captured view.
  Local reload and account-boundary migration are browser-tested. Authenticated
  cloud sync, exact sprite-to-bound collision fit, native WebView, screen-reader
  behavior, and frame-rate/memory profiling remain unverified.

## Required prototype and gates

1. Validate collision bounds against rendered sprite silhouettes; implement and
   test interruptible activity-priority animations and reduced-motion behavior.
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
