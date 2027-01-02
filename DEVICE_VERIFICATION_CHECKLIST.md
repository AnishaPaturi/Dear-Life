# Device Verification Checklist

**Status:** Automated local Chrome screenshots cover all seven rooms at eight
responsive widths and major pages at phone and desktop sizes. No physical
iPhone, Android device, or installed production-like PWA was tested.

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
| Built PWA app-shell offline reload | Passed in local Chrome preview | Service worker controlled the page, the preview was taken offline, and the cached world shell loaded after reload; installed lifecycle and offline writes remain unverified |
| Desktop Chrome visual pages | Passed for captured viewports | All major pages captured at 1440 × 960 CSS px; keyboard and screen-reader accessibility remain pending |
| Responsive scene dimensions and room interactions | Passed for captured local-browser scope | All seven rooms captured at 320, 375, 390, 430, 768, 1024, 1440 and 1920 CSS px; horizontal overflow assertions passed. Local reload also retained avatar, movement and furniture edits. Authenticated sync and native WebView remain unverified. |
| Medication notifications and privacy | Partially implemented; device verification blocked | Medication records and foreground reminders exist; durable native scheduler/device permissions remain unverified |
| Devotional audio/text and mythology offline content | Blocked/incomplete | Local reflection modules exist; licensed complete content/audio catalogs and offline rights remain unresolved |

## Local visual evidence

| View | Capture viewport | Status | Evidence |
|---|---:|---|---|
| Seven individual rooms | 320, 375, 390, 430, 768, 1024, 1440, 1920 CSS px | Captured and inspected | 56 PNG files under `artifacts\visual-qa\`; contact sheets included |
| Dashboard and 13 other major pages | 390 × 844 and 1440 × 960 CSS px | Captured and inspected | 28 PNG files under `artifacts\visual-qa\`; phone/desktop contact sheets included |
| Automated generation/reload checks | Chrome, local-preview account | Passed | `tests\capture-visual-matrix.mjs`; horizontal overflow, movement/customization concurrency, furniture editing/reload, legacy migration isolation, manifest palette, and cached offline shell reload |

These are local Chrome results, not native or authenticated multi-device
verification. Re-run the script after a production build; its optional
`playwright-core` setup is documented in the script header. Contact sheets and
all screenshot PNGs are saved under `artifacts\visual-qa\`.

Record device model, OS/browser version, build revision, steps, result, and
reproducible evidence when each check is actually performed. Do not mark a
check passed based on compilation or simulated browser APIs.
