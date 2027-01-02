# Device Verification Checklist

**Status:** A local browser visual/interaction pass was performed at a 749 × 668
CSS-pixel viewport. No physical iPhone, Android device, or installed
production-like PWA was tested.

| Platform/check | Status | Evidence / notes |
|---|---|---|
| iPhone app startup, safe areas, orientation, keyboard | Pending | Requires current Capacitor build and physical device |
| iPhone camera/photo and barcode scanner | Pending | Verify permission denial, retry, supported scanning and manual fallback |
| iPhone local notifications and notification actions | Pending | Current source audit found no durable native scheduler |
| iPhone background/closed-app timer and session recovery | Pending | Existing local timer code is not proof of native background execution |
| iPhone Booklynn deep link and authenticated sync | Blocked | Companion deployment and credentials required |
| iPhone offline persistence/restart/reconnect | Pending | Verify outbox and local state without losing queued mutations |
| iPhone audio interruptions, memory, battery, thermal behavior | Pending | No device measurements available |
| Android browser/native capability behavior | Pending | No Android native build/device verification |
| iOS Safari and installed PWA | Pending | Install/update/cache/notification behavior not tested |
| Desktop browsers, keyboard, mouse, screen reader | Pending | No accessibility/browser matrix run |
| Responsive scene dimensions and room interactions | Partially verified | Browser preview at 749 × 668; all seven rooms captured and inspected, plus furniture placement/rotation and a room-to-module route. Full mobile/desktop width matrix and persisted reload remain pending. |
| Medication notifications and privacy | Blocked | Medication module and durable scheduler do not yet exist |
| Devotional audio/text and mythology offline content | Blocked | Modules/content rights registry do not yet exist |

## Local visual evidence

| View | Capture viewport | Status | Notes |
|---|---:|---|---|
| Bedroom | 749 × 668 CSS px | Captured and inspected | Browser-canvas screenshot of the illustrated room stage |
| Kitchen | 749 × 668 CSS px | Captured and inspected | Browser-canvas screenshot of the illustrated room stage |
| Library | 749 × 668 CSS px | Captured and inspected | Browser-canvas screenshot of the illustrated room stage |
| Fitness Studio | 749 × 668 CSS px | Captured and inspected | Browser-canvas screenshot of the illustrated room stage |
| Study | 749 × 668 CSS px | Captured and inspected | Browser-canvas screenshot of the illustrated room stage |
| Garden | 749 × 668 CSS px | Captured and inspected | Browser-canvas screenshot of the illustrated room stage |
| Spiritual Sanctuary | 749 × 668 CSS px | Captured and inspected | Browser-canvas screenshot of the illustrated room stage |
| Dashboard | 749 × 668 CSS px | Captured and inspected | Separate route; no longer embedded below the room |
| All other modules at mobile and desktop widths | — | Pending | No complete page/viewport screenshot matrix is claimed |
| Desktop world and module screenshots | — | Pending | No desktop-sized browser viewport was available during this pass |

Browser-canvas screenshots were visually inspected during this session; no
image files were written to the repository. Capture and archive image evidence
for every major page and required viewport before treating visual verification
as complete.

Record device model, OS/browser version, build revision, steps, result, and
reproducible evidence when each check is actually performed. Do not mark a
check passed based on compilation or simulated browser APIs.
