# Device Verification Checklist

**Status:** All device checks are pending. No physical iPhone, Android device,
or installed production-like PWA was tested in this repository audit.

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
| Responsive scene dimensions and room interactions | Blocked | Interactive 2.5D rooms do not yet exist |
| Medication notifications and privacy | Blocked | Medication module and durable scheduler do not yet exist |
| Devotional audio/text and mythology offline content | Blocked | Modules/content rights registry do not yet exist |

Record device model, OS/browser version, build revision, steps, result, and
reproducible evidence when each check is actually performed. Do not mark a
check passed based on compilation or simulated browser APIs.
